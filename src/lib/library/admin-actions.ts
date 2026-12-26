"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { fmt } from "@/lib/i18n/config";
import { issueLicence } from "@/lib/licences/server";
import { messagesFor, openTicketForUser } from "@/lib/tickets/system";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type GrantResult = { ok: true; licenceCode: string | null } | { ok: false; error: "forbidden" | "no_account" | "generic" };

/**
 * Grants library access for every item in a purchase_request to its buyer,
 * issues the buyer's personal licence in the name they gave (once per account;
 * migration 0026), then marks the request done. This is the manual stand-in for a payment
 * webhook (PROJECT_BRIEF §8: no gateway yet) — an admin confirms the payment
 * happened outside the app, then clicks this.
 */
export async function grantPurchaseRequestAccess(requestId: string): Promise<GrantResult> {
  const adminUser = await getAdminUser();
  if (!adminUser) return { ok: false, error: "forbidden" };

  const admin = supabaseAdmin();
  if (!admin) return { ok: false, error: "generic" };

  const { data: request, error: fetchError } = await admin
    .from("purchase_requests")
    .select("id, user_id, name, items, locale, status")
    .eq("id", requestId)
    .single();
  if (fetchError || !request) return { ok: false, error: "generic" };
  if (!request.user_id) return { ok: false, error: "no_account" };
  // The approval action is safe to retry, but a completed/cancelled request must
  // not issue a second grant or send duplicate licence messages.
  if (request.status === "done") {
    const { data: existing } = await admin.from("licences").select("code").eq("user_id", request.user_id).neq("status", "replaced").order("issued_at", { ascending: false }).limit(1).maybeSingle();
    return { ok: true, licenceCode: existing?.code ?? null };
  }
  if (request.status === "cancelled") return { ok: false, error: "generic" };

  const slugs = [...new Set((request.items as { slug: string }[]).map((i) => i.slug))];
  const { data: products, error: productsError } = await admin.from("products").select("id, slug, title, title_en").in("slug", slugs);
  if (productsError) return { ok: false, error: "generic" };

  const rows = (products ?? []).map((p) => ({
    user_id: request.user_id as string,
    product_id: p.id,
    source: "purchase_request" as const,
    purchase_request_id: request.id,
    granted_by: adminUser.id,
  }));

  if (rows.length > 0) {
    // Re-granting an already-fulfilled request is harmless (unique constraint on user_id+product_id).
    const { error: insertError } = await admin.from("user_library").upsert(rows, { onConflict: "user_id,product_id" });
    if (insertError) {
      console.error("[admin/orders] grant failed:", insertError.message);
      return { ok: false, error: "generic" };
    }

    await admin.from("notifications").insert(
      (products ?? []).map((p) => ({
        user_id: request.user_id as string,
        title: `«${p.title}» به کتابخانه‌ات اضافه شد`,
        title_en: `"${p.title_en || p.title}" was added to your library`,
        href: "/library",
      })),
    );
  }

  const issuedLicences = [];
  for (const product of products ?? []) {
    const issued = await issueLicence(admin, {
      userId: request.user_id,
      holderName: request.name,
      purchaseRequestId: request.id,
      issuedBy: adminUser.id,
      productId: product.id,
    });
    if (!issued) return { ok: false, error: "generic" };
    if (issued.created) issuedLicences.push(issued.licence);
  }
  if (issuedLicences.length === 0) return { ok: false, error: "generic" };
  const issued = { licence: issuedLicences[0], created: true };

  // Send the licence code and activation steps to the buyer as an in-app ticket.
  // openTicketForUser also creates the user's notification, so the buyer sees it
  // in the bell and can open the full message from Support.
  if (issued.created) {
    const m = await messagesFor(request.locale);
    await openTicketForUser(admin, {
      userId: request.user_id,
      category: "billing",
      subject: m.systemTickets.licenceSubject,
      body: fmt(m.systemTickets.licenceBody, { name: request.name, code: issued.licence.code }),
    }).catch((err) => console.error("[admin/orders] licence ticket:", err));
  }

  await admin.from("purchase_requests").update({ status: "done" }).eq("id", requestId);
  revalidatePath("/admin/orders");
  return { ok: true, licenceCode: issued.licence.code };
}
