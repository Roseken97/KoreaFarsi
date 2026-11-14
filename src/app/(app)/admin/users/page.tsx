import type { Metadata } from "next";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { USER_STATUSES, listUsersForAdmin, type UserStatus } from "@/lib/users/admin";
import { appAdminAccess } from "../guard";
import { UsersView } from "./UsersView";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.usersAdmin.title, robots: { index: false } };
}

/** Users: who signed up, who is waiting for approval, and a way into each user's activity and tickets. */
export default async function UsersAdminPage(props: PageProps<"/admin/users">) {
  const [{ m }, access, params] = await Promise.all([getMessages(), appAdminAccess("/admin/users"), props.searchParams]);
  const t = m.usersAdmin;
  const query = (typeof params.q === "string" ? params.q : "").trim();
  const statusParam = typeof params.status === "string" ? params.status : "";
  const status = USER_STATUSES.includes(statusParam as UserStatus) ? (statusParam as UserStatus) : null;
  const newOnly = params.new === "1";
  const onlineOnly = params.online === "1";

  if (access !== "ok") {
    return (
      <div className="animate-fade-up max-w-3xl">
          <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
        <div className="mt-6">
          <Notice tone={access === "forbidden" ? "error" : undefined}>{access === "forbidden" ? t.forbidden : t.notConfigured}</Notice>
        </div>
      </div>
    );
  }

  const all = await listUsersForAdmin(supabaseAdmin()!);
  return <UsersView all={all} status={status} newOnly={newOnly} query={query} onlineOnly={onlineOnly} />;
}
