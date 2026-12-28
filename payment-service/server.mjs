import http from "node:http";
import { createClient } from "@supabase/supabase-js";

const port = Number(process.env.PORT || 3000);
const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const paypingToken = process.env.PAYPING_TOKEN;
const selectedGateway = (process.env.PAYMENT_GATEWAY || (paypingToken ? "payping" : "zarinpal")).toLowerCase();
const merchantId = process.env.ZARINPAL_MERCHANT_ID;
const zibalMerchant = process.env.ZIBAL_MERCHANT;
const appUrl = (process.env.APP_URL || "https://koreafarsi.ir").replace(/\/$/, "");
const mode = process.env.ZARINPAL_MODE === "sandbox" ? "sandbox" : "production";
const zarinApi = mode === "sandbox" ? "https://sandbox.zarinpal.com/pg/v4/payment" : "https://payment.zarinpal.com/pg/v4/payment";
const zarinStartPay = mode === "sandbox" ? "https://sandbox.zarinpal.com/pg/StartPay/" : "https://www.zarinpal.com/pg/StartPay/";
const paypingApi = "https://api.payping.ir/v3/pay";
const zibalApi = "https://gateway.zibal.ir/v1";
if (!supabaseUrl || !serviceKey) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
if (!["payping", "zarinpal", "zibal"].includes(selectedGateway)) throw new Error("PAYMENT_GATEWAY must be payping, zarinpal, or zibal");
if (selectedGateway === "payping" && !paypingToken) throw new Error("PAYPING_TOKEN is required when PAYMENT_GATEWAY=payping");
if (selectedGateway === "zarinpal" && !merchantId) throw new Error("ZARINPAL_MERCHANT_ID is required when PAYMENT_GATEWAY=zarinpal");
if (selectedGateway === "zibal" && !zibalMerchant) throw new Error("ZIBAL_MERCHANT is required when PAYMENT_GATEWAY=zibal");
const availableGateways = ["zibal", "zarinpal"].filter((gateway) => gateway === "zibal" ? Boolean(zibalMerchant) : Boolean(merchantId));
const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const allowedOrigins = new Set([
  ...(process.env.CORS_ORIGIN || "").split(","),
  "https://app.koreafarsi.ir",
  "https://koreafarsi.ir",
  "https://www.koreafarsi.ir",
].map((origin) => origin.trim()).filter(Boolean));
function send(res, code, value, req) {
  const origin = String(req?.headers?.origin || "");
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-headers": "content-type, authorization",
    "access-control-allow-methods": "POST, GET, OPTIONS",
    ...(allowedOrigins.has(origin) ? { "access-control-allow-origin": origin, vary: "Origin" } : {}),
  };
  res.writeHead(code, headers);
  res.end(JSON.stringify(value));
}
async function body(req) {
  let raw = "";
  for await (const chunk of req) { raw += chunk; if (raw.length > 20000) throw new Error("body too large"); }
  const type = String(req.headers["content-type"] || "");
  if (type.includes("application/x-www-form-urlencoded")) return Object.fromEntries(new URLSearchParams(raw));
  return JSON.parse(raw || "{}");
}
async function userFrom(req) {
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : "";
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}
async function zarin(path, payload) {
  const response = await fetch(`${zarinApi}/${path}.json`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ merchant_id: merchantId, ...payload }) });
  if (!response.ok) throw new Error(`gateway http ${response.status}`);
  return response.json();
}
async function zibal(path, payload) {
  const response = await fetch(`${zibalApi}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ merchant: zibalMerchant, ...payload }) });
  let data = null;
  try { data = await response.json(); } catch {}
  return { status: response.status, data };
}
async function payping(path, payload) {
  const response = await fetch(`https://api.payping.ir/v3/pay${path}`, {
    method: "POST",
    headers: { accept: "application/json", authorization: `Bearer ${paypingToken}`, "cache-control": "no-cache", "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  let data = null;
  try { data = await response.json(); } catch {}
  return { status: response.status, data };
}
function newLicenceCode() {
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const part = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `KF-${part()}-${part()}-${part()}`;
}
async function issueLicenceForPayment(order) {
  const { data: existing } = await admin.from("licences").select("id, code").eq("user_id", order.user_id).neq("status", "replaced").maybeSingle();
  if (existing) return existing;
  const [{ data: profile }, { data: authUser }] = await Promise.all([
    admin.from("profiles").select("name").eq("id", order.user_id).maybeSingle(),
    admin.auth.admin.getUserById(order.user_id),
  ]);
  const holder = String(profile?.name || authUser?.user?.user_metadata?.full_name || authUser?.user?.email || "KoreaFarsi user").trim().slice(0, 120) || "KoreaFarsi user";
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newLicenceCode();
    const { data, error } = await admin.from("licences").insert({ user_id: order.user_id, code, holder_name: holder, status: "active", max_devices: 2, platform_mode: "any", payment_order_id: order.id }).select("id, code").maybeSingle();
    if (data) { await admin.from("account_devices").delete().eq("user_id", order.user_id); return data; }
    if (error?.code === "23505") {
      const { data: raced } = await admin.from("licences").select("id, code").eq("user_id", order.user_id).neq("status", "replaced").maybeSingle();
      if (raced) return raced;
      continue;
    }
    throw new Error(error?.message || "licence issue failed");
  }
  throw new Error("licence code collision");
}

function appliesToProduct(discount, product, courseId) {
  if (discount.scope === "all") return true;
  if (discount.scope === "courses") return product.category === "course" && Boolean(courseId);
  if (discount.scope === "products") return product.category !== "course";
  if (discount.scope === "selected") return (discount.target_product_ids || []).includes(product.id) ||
    Boolean(courseId && (discount.target_course_ids || []).includes(courseId));
  return false;
}
async function isAuthorizedAdminTest(req, user, product) {
  if (!product || product.is_available || !product.admin_test_purchase_enabled || product.is_coming_soon) return false;
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : "";
  let aal = "";
  try { aal = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).aal; } catch {}
  if (aal !== "aal2") return false;
  const allowedEmails = (process.env.ADMIN_EMAILS || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  if (user.email && allowedEmails.includes(user.email.toLowerCase())) return true;
  const { data: role, error } = await admin.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
  return !error && ["superadmin", "admin"].includes(role?.role);
}
async function priceForProduct(product, couponCode = "", adminTest = false) {
  let courseId = null;
  if (product.category === "course") {
    const { data: course } = await admin.from("courses").select("id,is_available").eq("product_id", product.id).maybeSingle();
    if (!course || (!course.is_available && !adminTest)) return { error: "product_unavailable" };
    courseId = course.id;
  }
  const base = Number(product.price);
  const now = new Date();
  const { data: rows, error } = await admin.from("store_coupons")
    .select("id,code,discount_mode,scope,discount_percent,discount_toman,active,starts_at,ends_at,max_redemptions,redemption_count,target_product_ids,target_course_ids")
    .eq("active", true);
  if (error) { console.error("[payment] discounts:", error.message); return { error: "discount_unavailable" }; }
  const applicable = (rows || []).filter((d) =>
    (!d.starts_at || new Date(d.starts_at) <= now) &&
    (!d.ends_at || new Date(d.ends_at) > now) &&
    appliesToProduct(d, product, courseId) &&
    (d.max_redemptions == null || d.redemption_count < d.max_redemptions));
  const code = String(couponCode || "").trim().toUpperCase();
  const candidate = code
    ? applicable.find((d) => d.discount_mode === "coupon" && d.code === code)
    : applicable.filter((d) => d.discount_mode === "automatic").sort((a,b) => valueOf(b,base)-valueOf(a,base))[0];
  if (code && !candidate) return { error: "coupon_invalid" };
  const discount = candidate ? Math.min(base - 1, valueOf(candidate, base)) : 0;
  return { base, amount: base - Math.max(0, discount), discount: Math.max(0, discount), discountId: candidate?.id || null, couponCode: code || null };
}
function valueOf(discount, base) {
  return discount.discount_percent != null ? Math.floor(base * Number(discount.discount_percent) / 100) : Number(discount.discount_toman || 0);
}
async function quotePayment(req, res) {
  const user = await userFrom(req);
  if (!user) return send(res, 401, { error: "login_required" }, req);
  const { productId, couponCode, adminTest } = await body(req);
  if (typeof productId !== "string") return send(res, 400, { error: "invalid_product" }, req);
  const { data: product } = await admin.from("products").select("id,price,is_available,is_coming_soon,admin_test_purchase_enabled,category").eq("id", productId).maybeSingle();
  const allowedTest = adminTest === true && await isAuthorizedAdminTest(req, user, product);
  if (!product || (!product.is_available && !allowedTest) || product.is_coming_soon || Number(product.price) <= 0) return send(res, 400, { error: "product_unavailable" }, req);
  const price = await priceForProduct(product, couponCode, allowedTest);
  if (price.error) return send(res, 400, { error: price.error }, req);
  return send(res, 200, { baseAmountToman: price.base, amountToman: price.amount, discountToman: price.discount, couponApplied: Boolean(price.couponCode) }, req);
}

async function requestPayment(req, res) {
  const user = await userFrom(req);
  if (!user) return send(res, 401, { error: "login_required" }, req);
  const { productId, planCode, gateway: requestedGateway, couponCode, adminTest } = await body(req);
  const gateway = requestedGateway == null ? selectedGateway : requestedGateway;
  if (!["zibal", "zarinpal", "payping"].includes(gateway) || (gateway === "zibal" && !zibalMerchant) || (gateway === "zarinpal" && !merchantId) || (gateway === "payping" && !paypingToken)) return send(res, 400, { error: "gateway_unavailable" }, req);
  let product = null; let amountToman = 0; let description = ""; let orderMetadata = {}; let price = null;
  if (typeof planCode === "string") {
    if (couponCode) return send(res, 400, { error: "coupon_invalid" }, req);
    const { data, error } = await admin.from("ai_credit_plans").select("id,name,price,duration_days,active,published,public_code").eq("public_code", planCode).maybeSingle();
    if (error || !data || !data.active || !data.published || data.price <= 0) return send(res, 400, { error: "plan_unavailable" }, req);
    amountToman = Math.floor(Number(data.price));
    description = `KoreaFarsi Mini Plus: ${data.name}`.slice(0, 250);
    orderMetadata = { kind: "mini_plus", plan_code: data.public_code, plan_name: data.name };
  } else {
    if (typeof productId !== "string") return send(res, 400, { error: "invalid_product" }, req);
    const { data, error } = await admin.from("products").select("id,slug,title,price,is_available,is_coming_soon,admin_test_purchase_enabled,category").eq("id", productId).maybeSingle();
    const allowedTest = adminTest === true && await isAuthorizedAdminTest(req, user, data);
    if (error || !data || (!data.is_available && !allowedTest) || data.is_coming_soon || data.price <= 0) return send(res, 400, { error: "product_unavailable" }, req);
    product = data;
    price = await priceForProduct(data, couponCode, allowedTest);
    if (price.error) return send(res, 400, { error: price.error }, req);
    amountToman = price.amount;
    description = `KoreaFarsi: ${data.title}`.slice(0, 250);
    orderMetadata = { slug: data.slug, category: data.category, ...(allowedTest ? { admin_test: true } : {}), base_amount_toman: price.base,
      discount_toman: price.discount, ...(price.discountId ? { discount_id: price.discountId } : {}),
      ...(price.couponCode ? { coupon_code: price.couponCode } : {}) };
  }
  const { data: order, error: insertError } = await admin.from("payment_orders").insert({
    user_id: user.id, product_id: product?.id ?? null, amount_toman: amountToman,
    amount_rial: amountToman * 10, gateway, metadata: orderMetadata,
  }).select("id").single();
  if (insertError) { console.error("[payment] order create:", insertError.message); return send(res, 500, { error: "order_create_failed" }, req); }
  if (price?.discountId) {
    const { data: reserved, error: reserveError } = await admin.rpc("reserve_store_discount", { p_discount_id: price.discountId, p_order_id: order.id });
    if (reserveError || !reserved) {
      await admin.from("payment_orders").update({ status: "failed" }).eq("id", order.id);
      return send(res, 400, { error: "discount_unavailable" }, req);
    }
  }
  try {
    if (gateway === "payping") {
      const returnUrl = (process.env.PAYPING_RETURN_URL || "https://pay.koreafarsi.ir/payments/payping/callback").trim();
      const payerIdentity = String(user.email || user.user_metadata?.phone || "").trim();
      const result = await payping("", {
        amount: amountToman,
        returnUrl,
        ...(payerIdentity ? { payerIdentity } : {}),
        payerName: String(user.user_metadata?.full_name || "").slice(0, 100),
        description,
        clientRefId: order.id,
      });
      const paymentCode = result.data?.paymentCode;
      const paymentUrl = result.data?.url;
      if (result.status !== 200 || !paymentCode || !paymentUrl) {
        const provider = result.data && typeof result.data === "object" ? result.data : {};
        const providerCode = String(provider.errorCode ?? provider.code ?? provider.metaData?.code ?? "").slice(0, 40);
        const providerMessage = String(provider.message ?? provider.title ?? provider.error ?? provider.detail ?? "").replace(/[\\r\\n]+/g, " ").slice(0, 300);
        const validationFields = provider.errors && typeof provider.errors === "object" ? Object.keys(provider.errors).slice(0, 10).join(",") : "";
        throw new Error(`payping create failed: HTTP ${result.status}${providerCode ? ` code=${providerCode}` : ""}${providerMessage ? ` message=${providerMessage}` : ""}${validationFields ? ` fields=${validationFields}` : ""}`);
      }
      const { error } = await admin.from("payment_orders").update({ authority: String(paymentCode) }).eq("id", order.id).eq("status", "pending");
      if (error) throw error;
      return send(res, 200, { paymentUrl }, req);
    }
    if (gateway === "zibal") {
      const callbackUrl = (process.env.ZIBAL_CALLBACK_URL || "https://pay.koreafarsi.ir/payments/zibal/callback").trim();
      const result = await zibal("request", {
        amount: amountToman * 10,
        callbackUrl: `${callbackUrl}?order_id=${encodeURIComponent(order.id)}`,
        description,
        orderId: order.id,
        ...(user.user_metadata?.phone ? { mobile: String(user.user_metadata.phone).replace(/\\D/g, "").slice(-11) } : {}),
      });
      const trackId = result.data?.trackId;
      if (result.status !== 200 || Number(result.data?.result) !== 100 || !trackId) {
        const msg = String(result.data?.message || "").replace(/[\\r\\n]+/g, " ").slice(0, 240);
        throw new Error(`zibal create failed: HTTP ${result.status} result=${result.data?.result ?? "unknown"}${msg ? ` message=${msg}` : ""}`);
      }
      const { error } = await admin.from("payment_orders").update({ authority: String(trackId) }).eq("id", order.id).eq("status", "pending");
      if (error) throw error;
      return send(res, 200, { paymentUrl: `https://gateway.zibal.ir/start/${encodeURIComponent(trackId)}` }, req);
    }
    const callbackUrl = process.env.PAYMENT_CALLBACK_URL || "https://pay.koreafarsi.ir/payments/callback";
    const result = await zarin("request", { amount: amountToman * 10, currency: "IRR", description, callback_url: `${callbackUrl}?order_id=${order.id}`, metadata: { email: user.email } });
    const authority = result?.data?.authority;
    if (!authority) throw new Error("gateway did not return authority");
    const { error } = await admin.from("payment_orders").update({ authority }).eq("id", order.id).eq("status", "pending");
    if (error) throw error;
    return send(res, 200, { paymentUrl: `${zarinStartPay}${authority}` }, req);
  } catch (error) {
    console.error("[payment] gateway request:", error.message);
    await admin.from("payment_orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
    if (price?.discountId) await admin.from("store_discount_reservations").delete().eq("payment_order_id", order.id).eq("status", "pending");
    return send(res, 502, { error: "gateway_unavailable" }, req);
  }
}
async function completePaidOrder(order, refId, res) {
  if (order.metadata?.discount_id) {
    const { error } = await admin.rpc("finalize_store_discount", { p_order_id: order.id });
    if (error) console.error("[payment] discount finalization:", error.message);
  }
  if (order.metadata?.kind === "mini_plus") {
    const { error } = await admin.rpc("activate_mini_subscription", { p_user_id: order.user_id, p_plan_code: order.metadata.plan_code, p_payment_order_id: order.id });
    if (error) { console.error("[payment] Mini Plus activation:", error.message); return res.writeHead(302, { location: `${appUrl}/ai-hub/plans?payment=failed` }).end(); }
    return res.writeHead(302, { location: `${appUrl}/ai-hub/plans?payment=success` }).end();
  }
  const { error: libraryError } = await admin.from("user_library").upsert({ user_id: order.user_id, product_id: order.product_id, source: "purchase_request" }, { onConflict: "user_id,product_id" });
  if (libraryError) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  try {
    await issueLicenceForPayment(order);
    return res.writeHead(302, { location: `${appUrl}/account/receipts/${encodeURIComponent(order.id)}` }).end();
  } catch (error) {
    console.error("[payment] licence issue:", error.message);
    return res.writeHead(302, { location: `${appUrl}/shop/payment/failed?reason=licence` }).end();
  }
}
function failedLocation(order) { return order?.metadata?.kind === "mini_plus" ? `${appUrl}/ai-hub/plans?payment=failed` : `${appUrl}/shop/payment/failed`; }
async function zarinpalCallback(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const authority = url.searchParams.get("Authority");
  const status = url.searchParams.get("Status");
  const orderId = url.searchParams.get("order_id");
  if (!authority || !orderId) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  const { data: order } = await admin.from("payment_orders").select("*").eq("id", orderId).eq("authority", authority).eq("gateway", "zarinpal").maybeSingle();
  if (!order) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  if (status !== "OK") return res.writeHead(302, { location: failedLocation(order) }).end();
  let refId = order.ref_id || "";
  if (order.status !== "paid") {
    const result = await zarin("verify", { amount: order.amount_rial, authority });
    if (![100, 101].includes(result?.data?.code)) {
      await admin.from("payment_orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
      return res.writeHead(302, { location: failedLocation(order) }).end();
    }
    refId = String(result.data.ref_id || "");
    const { error } = await admin.from("payment_orders").update({ status: "paid", ref_id: refId, paid_at: new Date().toISOString() }).eq("id", order.id).eq("status", "pending");
    if (error) return res.writeHead(302, { location: failedLocation(order) }).end();
    order.status = "paid";
  }
  return completePaidOrder(order, refId, res);
}
async function zibalCallback(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return res.writeHead(405, { allow: "GET, POST" }).end();
  const callback = req.method === "POST" ? await body(req) : Object.fromEntries(new URL(req.url, `http://${req.headers.host}`).searchParams);
  const orderId = String(callback.order_id || callback.orderId || "");
  const trackId = String(callback.trackId || "");
  if (!trackId || !orderId) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  const { data: order } = await admin.from("payment_orders").select("*").eq("id", orderId).eq("authority", trackId).eq("gateway", "zibal").maybeSingle();
  if (!order) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  if (String(callback.success) !== "1") return res.writeHead(302, { location: failedLocation(order) }).end();
  let refId = order.ref_id || trackId;
  if (order.status !== "paid") {
    const verified = await zibal("verify", { trackId: Number(trackId) || trackId });
    if (verified.status !== 200 || ![100, 201].includes(Number(verified.data?.result))) {
      console.error("[payment] Zibal verification failed:", verified.status, verified.data?.result);
      return res.writeHead(302, { location: failedLocation(order) }).end();
    }
    const verifiedOrderId = String(verified.data?.orderId || "");
    const verifiedAmount = Number(verified.data?.amount);
    if ((verifiedOrderId && verifiedOrderId !== order.id) || (Number.isFinite(verifiedAmount) && verifiedAmount !== Number(order.amount_rial))) {
      console.error("[payment] Zibal verification response did not match order:", order.id);
      return res.writeHead(302, { location: failedLocation(order) }).end();
    }
    refId = String(verified.data?.refNumber || trackId);
    const { error } = await admin.from("payment_orders").update({ status: "paid", ref_id: refId, paid_at: new Date().toISOString() }).eq("id", order.id).eq("status", "pending");
    if (error) {
      const { data: current } = await admin.from("payment_orders").select("status").eq("id", order.id).maybeSingle();
      if (current?.status !== "paid") return res.writeHead(302, { location: failedLocation(order) }).end();
    }
    order.status = "paid";
  }
  return completePaidOrder(order, refId, res);
}
async function paypingCallback(req, res) {
  if (req.method !== "POST") return res.writeHead(405, { allow: "POST" }).end();
  const form = await body(req);
  let data = {};
  try { data = typeof form.data === "string" ? JSON.parse(form.data) : (form.data || {}); }
  catch { return res.writeHead(400).end("invalid callback"); }
  const orderId = String(data.clientRefId || "");
  const paymentCode = String(data.paymentCode || "");
  const paymentRefId = String(data.paymentRefId || "");
  const receivedAmount = Number(data.amount);
  const paidStatus = String(form.status) === "1";
  const { data: order } = await admin.from("payment_orders").select("*").eq("id", orderId).eq("gateway", "payping").eq("authority", paymentCode).maybeSingle();
  if (!order) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  if (!paidStatus || !paymentRefId || receivedAmount !== Number(order.amount_toman)) {
    if (order.status === "pending") await admin.from("payment_orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
    return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  }
  let refId = order.ref_id || paymentRefId;
  if (order.status !== "paid") {
    const verified = await payping("/verify", { paymentRefId, paymentCode, amount: Number(order.amount_toman) });
    const alreadyVerified = verified.status === 409 && Number(verified.data?.metaData?.code) === 110;
    if (verified.status !== 200 && !alreadyVerified) {
      console.error("[payment] PayPing verification pending/failed:", verified.status);
      return res.writeHead(302, { location: `${appUrl}/shop/payment/failed?reason=verification` }).end();
    }
    if (verified.status === 200) {
      const confirmed = verified.data && typeof verified.data === "object" ? verified.data : {};
      const confirmedCode = String(confirmed.code ?? confirmed.paymentCode ?? "");
      const matchesOrder =
        String(confirmed.clientRefId ?? "") === order.id &&
        confirmedCode === paymentCode &&
        String(confirmed.paymentRefId ?? "") === paymentRefId &&
        Number(confirmed.amount) === Number(order.amount_toman);
      if (!matchesOrder) {
        console.error("[payment] PayPing verification response did not match order:", {
          orderId: order.id,
          hasClientRefId: Boolean(confirmed.clientRefId),
          hasCode: Boolean(confirmedCode),
          hasPaymentRefId: Boolean(confirmed.paymentRefId),
          amountMatches: Number(confirmed.amount) === Number(order.amount_toman),
        });
        return res.writeHead(302, { location: `${appUrl}/shop/payment/failed?reason=verification` }).end();
      }
    }
    refId = String(verified.data?.paymentRefId || paymentRefId);
    const { error } = await admin.from("payment_orders").update({ status: "paid", ref_id: refId, paid_at: new Date().toISOString() }).eq("id", order.id).eq("status", "pending");
    if (error) {
      const { data: current } = await admin.from("payment_orders").select("status").eq("id", order.id).maybeSingle();
      if (current?.status !== "paid") return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
    }
    order.status = "paid";
  }
  return completePaidOrder(order, refId, res);
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (req.method === "OPTIONS") return send(res, 204, {}, req);
    if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { ok: true, miniPlusPlans: true, discounts: true, gateway: selectedGateway, availableGateways }, req);
    if (req.method === "POST" && url.pathname === "/payments/request") return requestPayment(req, res);
    if (req.method === "POST" && url.pathname === "/payments/quote") return quotePayment(req, res);
    if (url.pathname === "/payments/callback" && req.method === "GET") return zarinpalCallback(req, res);
    if (url.pathname === "/payments/zibal/callback") return zibalCallback(req, res);
    if (url.pathname === "/payments/payping/callback") return paypingCallback(req, res);
    return send(res, 404, { error: "not_found" }, req);
  } catch (error) {
    console.error("[payment] request error:", error.message);
    if (!res.headersSent) send(res, 500, { error: "internal_error" }, req);
  }
});
server.listen(port, "127.0.0.1", () => console.log(`payment service listening on ${port}; gateway=${selectedGateway}`));
