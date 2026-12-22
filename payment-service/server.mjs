import http from "node:http";
import { createClient } from "@supabase/supabase-js";

const port = Number(process.env.PORT || 3000);
const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const merchantId = process.env.ZARINPAL_MERCHANT_ID;
const appUrl = (process.env.APP_URL || "https://koreafarsi.ir").replace(/\/$/, "");
const mode = process.env.ZARINPAL_MODE === "sandbox" ? "sandbox" : "production";
const api = mode === "sandbox" ? "https://sandbox.zarinpal.com/pg/v4/payment" : "https://payment.zarinpal.com/pg/v4/payment";
const startPay = mode === "sandbox" ? "https://sandbox.zarinpal.com/pg/StartPay/" : "https://www.zarinpal.com/pg/StartPay/";
if (!supabaseUrl || !serviceKey || !merchantId) throw new Error("SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and ZARINPAL_MERCHANT_ID are required");
const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const headers = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": process.env.CORS_ORIGIN || "https://koreafarsi.ir", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST, GET, OPTIONS" };
function send(res, code, body) { res.writeHead(code, headers); res.end(JSON.stringify(body)); }
async function body(req) { let s = ""; for await (const c of req) { s += c; if (s.length > 20000) throw new Error("body too large"); } return JSON.parse(s || "{}"); }
async function userFrom(req) {
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : "";
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}
async function zarin(path, payload) {
  const r = await fetch(`${api}/${path}.json`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ merchant_id: merchantId, ...payload }) });
  if (!r.ok) throw new Error(`gateway http ${r.status}`);
  return r.json();
}
function newLicenceCode() {
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const part = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `KF-${part()}-${part()}-${part()}`;
}
async function issueLicenceForPayment(order) {
  // The licences table intentionally has one current licence per account. A repeat
  // callback therefore returns the existing licence instead of issuing a second one.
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
async function requestPayment(req, res) {
  const user = await userFrom(req); if (!user) return send(res, 401, { error: "login_required" });
  const { productId, planCode } = await body(req);
  let product = null; let plan = null; let amountToman = 0; let description = ""; let orderMetadata = {};
  if (typeof planCode === "string") {
    const { data, error } = await admin.from("ai_credit_plans").select("id,name,price,duration_days,active,published,public_code").eq("public_code", planCode).maybeSingle();
    if (error || !data || !data.active || !data.published || data.price <= 0) return send(res, 400, { error: "plan_unavailable" });
    plan = data; amountToman = Math.floor(Number(data.price)); description = `KoreaFarsi Mini Plus: ${data.name}`.slice(0, 250); orderMetadata = { kind: "mini_plus", plan_code: data.public_code, plan_name: data.name };
  } else {
    if (typeof productId !== "string") return send(res, 400, { error: "invalid_product" });
    const { data, error } = await admin.from("products").select("id,slug,title,price,is_available,is_coming_soon,category").eq("id", productId).maybeSingle();
    if (error || !data || !data.is_available || data.is_coming_soon || data.price <= 0) return send(res, 400, { error: "product_unavailable" });
    product = data; amountToman = Math.floor(Number(data.price)); description = `KoreaFarsi: ${data.title}`.slice(0, 250); orderMetadata = { slug: data.slug, category: data.category };
  }
  const callback = `${process.env.PAYMENT_CALLBACK_URL || "https://pay.koreafarsi.ir/payments/callback"}`;
  const { data: order, error: insertError } = await admin.from("payment_orders").insert({ user_id: user.id, product_id: product?.id ?? null, amount_toman: amountToman, amount_rial: amountToman * 10, metadata: orderMetadata }).select("id").single();
  if (insertError) return send(res, 500, { error: "order_create_failed" });
  try {
    const result = await zarin("request", { amount: amountToman * 10, currency: "IRR", description, callback_url: `${callback}?order_id=${order.id}`, metadata: { email: user.email } });
    const authority = result?.data?.authority;
    if (!authority) throw new Error("gateway did not return authority");
    await admin.from("payment_orders").update({ authority }).eq("id", order.id);
    return send(res, 200, { paymentUrl: `${startPay}${authority}` });
  } catch { await admin.from("payment_orders").update({ status: "failed" }).eq("id", order.id); return send(res, 502, { error: "gateway_unavailable" }); }
}
async function callback(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`); const authority = url.searchParams.get("Authority"); const status = url.searchParams.get("Status"); const orderId = url.searchParams.get("order_id");
  if (!authority || status !== "OK") return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  const { data: order } = await admin.from("payment_orders").select("*").eq("id", orderId).eq("authority", authority).maybeSingle();
  if (!order) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  let refId = order.ref_id || "";
  if (order.status !== "paid") {
    const result = await zarin("verify", { amount: order.amount_rial, authority }); const code = result?.data?.code;
    if (![100, 101].includes(code)) { await admin.from("payment_orders").update({ status: "failed" }).eq("id", order.id); return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end(); }
    refId = String(result.data.ref_id || "");
    const { error: paidError } = await admin.from("payment_orders").update({ status: "paid", ref_id: refId, paid_at: new Date().toISOString() }).eq("id", order.id).eq("status", "pending");
    if (paidError) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  }
  if (order.metadata?.kind === "mini_plus") {
    const { error } = await admin.rpc("activate_mini_subscription", { p_user_id: order.user_id, p_plan_code: order.metadata.plan_code, p_payment_order_id: order.id });
    if (error) { console.error("[payment] Mini Plus activation:", error.message); return res.writeHead(302, { location: `${appUrl}/ai-hub/plans?payment=failed` }).end(); }
    return res.writeHead(302, { location: `${appUrl}/ai-hub/plans?payment=success` }).end();
  }
  const { error: libraryError } = await admin.from("user_library").upsert({ user_id: order.user_id, product_id: order.product_id, source: "purchase_request" }, { onConflict: "user_id,product_id" });
  if (libraryError) return res.writeHead(302, { location: `${appUrl}/shop/payment/failed` }).end();
  try {
    const licence = await issueLicenceForPayment(order);
    return res.writeHead(302, { location: `${appUrl}/shop/payment/success?ref=${encodeURIComponent(refId)}&licence=${encodeURIComponent(licence.code)}` }).end();
  } catch (e) {
    console.error("[payment] licence issue:", e);
    return res.writeHead(302, { location: `${appUrl}/shop/payment/failed?reason=licence` }).end();
  }
}
const server = http.createServer(async (req, res) => { try { if (req.method === "OPTIONS") return send(res, 204, {}); if (req.method === "GET" && req.url === "/health") return send(res, 200, { ok: true, miniPlusPlans: true }); if (req.method === "POST" && req.url === "/payments/request") return requestPayment(req, res); if (req.method === "GET" && req.url.startsWith("/payments/callback")) return callback(req, res); return send(res, 404, { error: "not_found" }); } catch (e) { console.error(e); send(res, 500, { error: "internal_error" }); } });
server.listen(port, "127.0.0.1", () => console.log(`payment service listening on ${port}`));
