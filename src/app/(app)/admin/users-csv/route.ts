import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toCsv } from "@/lib/users/csv";
import { listUsersForAdmin } from "@/lib/users/admin";

/** All users with their licence ID, status and activity counts, as a spreadsheet. */
export async function GET() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  if (!admin || !store) return new Response("Forbidden", { status: 403 });

  const users = await listUsersForAdmin(store);
  const csv = toCsv([
    ["licence_id", "licence_status", "email", "name", "status", "email_confirmed", "signed_up", "last_sign_in", "last_activity", "lessons_done", "pending_requests", "open_tickets", "phone", "birth_date", "user_id"],
    ...users.map((u) => [u.licence?.code ?? "", u.licence?.status ?? "", u.email, u.name, u.status, u.confirmed ? "yes" : "no", u.createdAt, u.lastSignInAt, u.lastActivityAt, u.lessonsDone, u.pendingRequests, u.openTickets, u.phone, u.birthDate, u.id]),
  ]);
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="users.csv"', "cache-control": "no-store" } });
}
