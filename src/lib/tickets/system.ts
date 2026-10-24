import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MESSAGES, fmt, isLocale, type Locale } from "@/lib/i18n/config";
import { applyOverrides } from "@/lib/site-copy/entries";
import { getCopyOverrides } from "@/lib/site-copy/queries";
import type { TicketCategory } from "./types";

/** Messages for a specific locale (not the request's) with admin copy edits applied. */
export async function messagesFor(locale: string | null | undefined) {
  const l: Locale = isLocale(locale) ? locale : "fa";
  return applyOverrides(MESSAGES[l], await getCopyOverrides(l));
}

/**
 * Opens a ticket for a user that starts with a message from the team (service-role client).
 * The user also gets a notification. Returns the ticket id, or null when anything failed
 * (callers treat this as best-effort and never block the main action on it).
 */
export async function openTicketForUser(
  store: SupabaseClient,
  { userId, category, subject, body }: { userId: string; category: TicketCategory; subject: string; body: string },
): Promise<string | null> {
  const { data: ticket, error } = await store
    .from("support_tickets")
    .insert({ user_id: userId, category, subject, status: "answered" })
    .select("id")
    .single();
  if (error || !ticket) {
    console.error("[tickets] open for user:", error?.message);
    return null;
  }

  const { error: messageError } = await store.from("support_ticket_messages").insert({ ticket_id: ticket.id, sender: "admin", body });
  if (messageError) {
    console.error("[tickets] first message:", messageError.message);
    await store.from("support_tickets").delete().eq("id", ticket.id);
    return null;
  }

  const [fa, en] = await Promise.all([messagesFor("fa"), messagesFor("en")]);
  await store.from("notifications").insert({
    user_id: userId,
    title: fmt(fa.systemTickets.notice, { subject }),
    title_en: fmt(en.systemTickets.notice, { subject }),
    href: "/account/help/tickets",
  });
  return ticket.id;
}
