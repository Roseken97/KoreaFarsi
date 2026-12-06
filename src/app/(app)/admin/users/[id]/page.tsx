import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Notice } from "@/components/ui/Notice";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getAdminUser, isAdminEmail, type AdminRole } from "@/lib/admin";
import { getMessages } from "@/lib/i18n/server";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getUserDetail } from "@/lib/users/admin";
import { appAdminAccess } from "../../guard";
import { UserDetailView } from "./UserDetailView";

export const metadata: Metadata = { robots: { index: false } };

/** One user: licence, counters, the activity log recorded under their licence ID, their tickets, and a form to open a ticket with them. */
export default async function UserDetailPage(props: PageProps<"/admin/users/[id]">) {
  const [{ m }, { id }] = await Promise.all([getMessages(), props.params]);
  const t = m.usersAdmin;
  const access = await appAdminAccess(`/admin/users/${id}`);

  if (access !== "ok") {
    return (
      <div className="animate-fade-up max-w-3xl">
        <SubPageHeader title={t.title} backHref="/admin/users" backLabel={t.detail.back} />
        <Notice tone={access === "forbidden" ? "error" : undefined}>{access === "forbidden" ? t.forbidden : t.notConfigured}</Notice>
      </div>
    );
  }

  const store = supabaseAdmin()!;
  const [detail, callerIsCreator, { data: products }, caller, { data: roleRow }] = await Promise.all([
    getUserDetail(store, id),
    isCreator(),
    store.from("products").select("id, title").eq("is_available", true).order("sort_order", { ascending: true }),
    getAdminUser(),
    store.from("admin_roles").select("role").eq("user_id", id).maybeSingle(),
  ]);
  if (!detail) notFound();
  return <UserDetailView detail={detail} id={id} products={(products ?? []) as { id: string; title: string }[]} protectedAccount={isAdminEmail(detail.row.email)} callerIsCreator={callerIsCreator} callerRole={caller?.adminRole ?? null} targetRole={(roleRow?.role as AdminRole | undefined) ?? null} />;
}
