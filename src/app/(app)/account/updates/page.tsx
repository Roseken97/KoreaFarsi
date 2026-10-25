import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";
import { getPublishedReleases } from "@/lib/updates/queries";
import { toNotice } from "@/lib/updates/types";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.appUpdates.page.title };
}

/** What's new: every published release, newest first. */
export default async function UpdatesPage() {
  const [{ m, locale }, releases] = await Promise.all([getMessages(), getPublishedReleases()]);
  const t = m.appUpdates.page;
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <p className="mb-4 text-sm text-ink-soft">{t.subtitle}</p>
      {releases.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {releases.map((r) => {
            const n = toNotice(r, locale);
            return (
              <li key={n.id} className="rounded-card bg-surface p-4 shadow-soft">
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                  <span className="rounded-full bg-cream-deep px-2.5 py-0.5 font-semibold text-ink" dir="ltr">
                    {n.version}
                  </span>
                  <span>{date(n.publishedAt)}</span>
                  {n.mandatory && <span className="rounded-full bg-blush-soft px-2 py-0.5 font-semibold text-blush">{t.mandatory}</span>}
                </div>
                <h2 className="mt-2 font-semibold text-ink" dir="auto">
                  {n.title}
                </h2>
                {n.notes && (
                  <p className="mt-1 text-sm leading-7 whitespace-pre-line text-ink-soft" dir="auto">
                    {n.notes}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
