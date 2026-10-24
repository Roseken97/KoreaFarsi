"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { openTicketForUser } from "@/lib/tickets/system";
import type { TicketCategory } from "@/lib/tickets/types";

export type SendTicketResult = { ok: true } | { ok: false; error: "forbidden" | "invalid" | "generic" };

const CATEGORIES: TicketCategory[] = ["technical", "billing", "courses", "account", "other"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** An admin starts a ticket with a user; it shows up in the user's Support list and notifies them. */
export async function sendTicketToUser(userId: string, category: TicketCategory, subject: string, message: string): Promise<SendTicketResult> {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  if (!admin || !store) return { ok: false, error: "forbidden" };

  const cleanSubject = subject.trim().slice(0, 120);
  const body = message.trim().slice(0, 4000);
  if (!UUID.test(userId) || !CATEGORIES.includes(category) || cleanSubject.length < 2 || body.length < 2) return { ok: false, error: "invalid" };

  const { data } = await store.auth.admin.getUserById(userId);
  if (!data.user) return { ok: false, error: "invalid" };

  const id = await openTicketForUser(store, { userId, category, subject: cleanSubject, body });
  if (!id) return { ok: false, error: "generic" };
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/tickets");
  return { ok: true };
}
