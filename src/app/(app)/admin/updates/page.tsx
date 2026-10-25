import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { listReleasesAdmin } from "@/lib/updates/admin-actions";
import { appAdminAccess } from "../guard";
import { UpdatesAdmin } from "./UpdatesAdmin";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.appUpdates.admin.title, robots: { index: false } };
}

/** Releases: write what changed in a version and publish it as an update for the app's users. */
export default async function UpdatesAdminPage() {
  const [{ m }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/updates")]);
  const t = m.appUpdates.admin;
  if (access !== "ok") {
    return <Notice tone={access === "forbidden" ? "error" : undefined}>{m.account.adminHub[access]}</Notice>;
  }
  const { releases, missingTable } = await listReleasesAdmin();
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="updates" />
      <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
      <p className="mt-1 mb-4 text-sm leading-6 text-ink-soft">{t.subtitle}</p>
      <div className="mb-6 rounded-card bg-cream-deep p-4 text-sm">
        <p className="font-semibold text-ink">{t.howTitle}</p>
        <ol className="mt-1 list-decimal ps-5 leading-7 text-ink-soft">
          {t.howSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
      {missingTable ? <Notice tone="error">{t.missingTable}</Notice> : <UpdatesAdmin releases={releases} />}
    </div>
  );
}
