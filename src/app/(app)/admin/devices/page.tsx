import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getSuspectAccounts } from "@/lib/devices/report";
import { getMessages } from "@/lib/i18n/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { appAdminAccess } from "../guard";
import { SuspectList } from "./SuspectList";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.devices.admin.title, robots: { index: false } };
}

/** Accounts whose device activity looks like a shared licence, with a support reset. */
export default async function DevicesAdminPage() {
  const [{ m }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/devices")]);
  const t = m.devices.admin;

  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="devices" />
      <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">{t.subtitle}</p>
      {access === "ok" ? (
        <SuspectList accounts={await getSuspectAccounts(supabaseAdmin()!)} />
      ) : (
        <Notice tone={access === "forbidden" ? "error" : undefined}>{m.account.adminHub[access]}</Notice>
      )}
    </div>
  );
}
