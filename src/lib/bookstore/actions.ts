"use server";
import { getProducts } from "@/lib/bookstore/catalog";
import { isPurchasable, priceFor, type Format } from "@/lib/bookstore/types";
import { getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { messagesFor, openTicketForUser } from "@/lib/tickets/system";
import { hasServiceRole, supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type PurchaseRequestInput = {
  name: string;
  contact: string;
  message: string;
  website: string; // honeypot — must stay empty
  lines: { slug: string; format: Format; quantity: number }[];
};

export type PurchaseRequestResult =
  | { ok: true }
  | { ok: false; error: "name" | "contact" | "empty" | "login" | "not_configured" | "generic" };

/**
 * Stores a purchase request (Phase 1 has no payment gateway).
 * Prices are recomputed from the catalog on the server, never trusted from the client.
 */
export async function submitPurchaseRequest(input: PurchaseRequestInput): Promise<PurchaseRequestResult> {
  const name = input.name?.trim().slice(0, 120) ?? "";
  const contact = input.contact?.trim().slice(0, 160) ?? "";
  const message = input.message?.trim().slice(0, 1000) ?? "";

  // Bots fill every field; pretend success so they don't retry.
  if (input.website) return { ok: true };
  if (!name) return { ok: false, error: "name" };
  if (contact.length < 3) return { ok: false, error: "contact" };
  if (!isSupabaseConfigured) return { ok: false, error: "not_configured" };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  const catalog = await getProducts();
  const items = (input.lines ?? [])
    .slice(0, 50)
    .map((line) => {
      const product = catalog.find((p) => p.slug === line.slug);
      const quantity = Math.min(Math.max(Math.floor(Number(line.quantity) || 0), 0), 20);
      // Courses have no PDF/print formats: their single line is stored as the default "pdf" format.
      const formatOk = product ? (product.format.length === 0 ? line.format === "pdf" : product.format.includes(line.format)) : false;
      if (!product || !isPurchasable(product) || !formatOk || quantity === 0) return null;
      return {
        slug: product.slug,
        title: product.title_en ? `${product.title} / ${product.title_en}` : product.title,
        format: line.format,
        quantity,
        unit_price: priceFor(product, line.format),
      };
    })
    .filter((i): i is NonNullable<typeof i> => i !== null);

  if (items.length === 0) return { ok: false, error: "empty" };
  // Access to a course is granted to an account, so a course request must belong to one.
  const hasCourse = items.some((i) => catalog.find((p) => p.slug === i.slug)?.category === "course");
  if (hasCourse && !auth.user) return { ok: false, error: "login" };
  const total = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);

  // Written by the server only (the public API can't insert requests; migration 0070), after the checks above.
  // A simple limit against flooding: at most 5 requests an hour from one account or one contact.
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not_configured" };
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const recent = auth.user
    ? await store.from("purchase_requests").select("id", { count: "exact", head: true }).eq("user_id", auth.user.id).gte("created_at", since)
    : await store.from("purchase_requests").select("id", { count: "exact", head: true }).eq("contact", contact).gte("created_at", since);
  if ((recent.count ?? 0) >= 5) return { ok: false, error: "generic" };
  const { error } = await store.from("purchase_requests").insert({
    user_id: auth.user?.id ?? null,
    name,
    contact,
    message: message || null,
    items,
    total,
    locale: await getLocale(),
  });

  if (error) {
    console.error("[bookstore] purchase request failed:", error.message);
    return { ok: false, error: "generic" };
  }

  // No payment gateway yet: open a ticket with the payment steps so the buyer knows what happens next.
  // Best effort only: the request is already saved, so a failure here never fails it.
  if (auth.user && hasServiceRole()) {
    const locale = await getLocale();
    const m = await messagesFor(locale);
    await openTicketForUser(supabaseAdmin()!, {
      userId: auth.user.id,
      category: "billing",
      subject: m.systemTickets.paymentSubject,
      body: fmt(m.systemTickets.paymentBody, { name }),
    }).catch((err) => console.error("[bookstore] payment ticket:", err));
  }
  return { ok: true };
}
