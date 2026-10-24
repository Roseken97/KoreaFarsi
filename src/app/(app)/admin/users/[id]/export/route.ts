import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toCsv } from "@/lib/users/csv";
import { getUserDetail } from "@/lib/users/admin";

/** One user's full activity log, every row keyed by their licence ID. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [admin, store, { id }] = [await getAdminUser(), supabaseAdmin(), await params];
  if (!admin || !store) return new Response("Forbidden", { status: 403 });

  const detail = await getUserDetail(store, id);
  if (!detail) return new Response("Not found", { status: 404 });

  const licenceId = detail.licence?.code ?? "";
  const csv = toCsv([
    ["licence_id", "email", "at", "event", "detail"],
    ...[...detail.events].reverse().map((e) => [licenceId, detail.row.email, e.at, e.kind, e.detail]),
  ]);
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="user-${licenceId || id}.csv"`, "cache-control": "no-store" } });
}
