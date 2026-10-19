import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getSuspectAccounts } from "@/lib/devices/report";
import { getMessages } from "@/lib/i18n/server";
import { getLicencesForAdmin } from "@/lib/licences/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { appAdminAccess } from "../guard";
import { LicenceList } from "./LicenceList";
import { SuspectList } from "./SuspectList";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.devices.admin.title, robots: { index: false } };
}

/** Licences (issue, reset device, revoke) and the accounts whose device activity looks shared. */
export default async function DevicesAdminPage(props: PageProps<"/admin/devices">) {
  const [{ m }, access, { q }] = await Promise.all([getMessages(), appAdminAccess("/admin/devices"), props.searchParams]);
  const t = m.devices.admin;
  const query = typeof q === "string" ? q : "";

  if (access !== "ok") {
    return (
      <div className="animate-fade-up max-w-3xl">
        <AdminNav active="devices" />
        <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
        <div className="mt-6">
          <Notice tone={access === "forbidden" ? "error" : undefined}>{m.account.adminHub[access]}</Notice>
        </div>
      </div>
    );
  }

  const admin = supabaseAdmin()!;
  const [licences, suspects] = await Promise.all([getLicencesForAdmin(admin, query), getSuspectAccounts(admin)]);

  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="devices" />
      <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">{t.subtitle}</p>
      <LicenceList licences={licences} query={query} />
      <h2 className="mt-10 font-display text-xl font-semibold">{t.suspectsTitle}</h2>
      <p className="mt-1 mb-4 text-sm text-ink-soft">{t.suspectsSubtitle}</p>
      <SuspectList accounts={suspects} />
    </div>
  );
}
