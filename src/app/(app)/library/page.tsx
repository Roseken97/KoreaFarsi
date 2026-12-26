import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LibraryCard } from "@/components/library/LibraryCard";
import Link from "next/link";
import { ApprovedArt } from "@/components/approved-dlgn/art";
import "@/components/approved-dlgn/approved.css";
import { getMyLibrary } from "@/lib/library/queries";
import { getMessages } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.library.metaTitle };
}

/**
 * My Library (Phase 2, part 1). Entries appear only after an admin manually
 * grants access from /admin/orders — there is no payment gateway yet.
 */
export default async function LibraryPage() {
  if (isSupabaseConfigured && !(await getCurrentUser())) redirect("/auth/login?next=/library");

  const [{ m, locale }, entries] = await Promise.all([getMessages(), getMyLibrary()]);
  const t = m.library;

  const tr = (fa: string, en: string) => locale === "fa" ? fa : en;
  return (
    <div className="kf-approved-dlgn" data-page="library">
      <div className="kf-section-title">{t.title}</div>
      <div className="lib-page">
      <section className="lib-hero"><div className="lib-hero-copy"><span lang="ko" dir="ltr">내 서재</span><h1>{tr("از همین‌جا مطالعه کن","Start reading right here")}</h1><p>{tr("کتاب‌ها و منابعی که بهشون دسترسی داری.","Your books and learning resources in one place.")}</p></div><div className="lib-hero-art"><ApprovedArt name="library0"/></div></section>
      {entries.length === 0 ? <div className="lib-empty"><div className="lib-empty-art"><ApprovedArt name="library3"/></div><h2>{tr("کتابخونه هنوز خالیه","Your library is empty")}</h2><p>{tr("کتاب‌هایی که تهیه می‌کنی، بعد از تأیید خرید اینجا قرار می‌گیرن.","Your purchased books appear here after confirmation.")}</p><Link className="lib-store" href="/shop/bookstore"><span>{tr("رفتن به فروشگاه","Browse the shop")}</span><ApprovedArt name="library4"/></Link></div> :
      <div className="lib-owned"><div className="lib-section-title"><h2>{tr("کتاب‌های من","My books")}</h2></div>{entries.map(entry=><LibraryCard key={entry.id} entry={entry}/>)}</div>}
      </div>
    </div>
  );
}
