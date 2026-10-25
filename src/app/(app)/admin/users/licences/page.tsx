import type { Metadata } from "next";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { listLicencesForControl } from "@/lib/users/admin";
import { appAdminAccess } from "../../guard";
import { LicencesView } from "./LicencesView";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.usersAdmin.licences.title, robots: { index: false } };
}

/** Every licence on one page: per-licence device mode and status, plus bulk changes for the selected licences or all of them. */
export default async function UsersLicencesPage() {
  const [{ m }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/users/licences")]);
  if (access !== "ok") {
    return <Notice tone={access === "forbidden" ? "error" : undefined}>{access === "forbidden" ? m.usersAdmin.forbidden : m.usersAdmin.notConfigured}</Notice>;
  }
  const licences = await listLicencesForControl(supabaseAdmin()!);
  return <LicencesView licences={licences} />;
}
