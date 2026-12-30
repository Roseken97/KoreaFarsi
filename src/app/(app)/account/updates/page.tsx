import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";
import { getPublishedReleases } from "@/lib/updates/queries";
import { toNotice } from "@/lib/updates/types";
import { DetailEmpty, DetailHero } from "../AccountDetailDesign";
import "../account-detail.css";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.appUpdates.page.title };
}

export default async function UpdatesPage() {
  const [{ m, locale }, releases] = await Promise.all([getMessages(), getPublishedReleases()]);
  const t = m.appUpdates.page;
  const fa = locale === "fa";
  const date = (iso: string) => new Date(iso).toLocaleDateString(fa ? "fa-IR" : "en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="animate-fade-up kad-page">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <div className="kad-stack">
        <DetailHero art="updates" tone="blue" title={fa ? "تازه‌های کوریافارسی" : "What's new"} body={t.subtitle} />
        {releases.length === 0 ? (
          <DetailEmpty art="updates" text={t.empty} />
        ) : (
          <ol className="kad-release-list">
            {releases.map((r, index) => {
              const n = toNotice(r, locale);
              return (
                <li key={n.id} className="kad-release" data-latest={index === 0}>
                  <div className="kad-release-meta">
                    <span className="kad-badge" data-tone="blue" dir="ltr">{n.version}</span>
                    {index === 0 && <span className="kad-badge" data-tone="mint">{fa ? "آخرین نسخه" : "Latest release"}</span>}
                    {n.mandatory && <span className="kad-badge" data-tone="danger">{t.mandatory}</span>}
                    <time dateTime={n.publishedAt}>{date(n.publishedAt)}</time>
                  </div>
                  <h2><bdi>{n.title}</bdi></h2>
                  {n.notes && <p dir="auto">{n.notes}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
