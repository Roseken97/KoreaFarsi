import Image from "next/image";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LibraryCard } from "@/components/library/LibraryCard";
import { PageHeader } from "@/components/shell/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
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

  return (
    <div className="animate-fade-up">
      <PageHeader />
      <section className="flex items-center justify-between gap-2 rounded-[24px] border border-[#e9e3f2] bg-[linear-gradient(125deg,#f9f4fe,#fff8f9)] px-4 py-3">
        <div className="min-w-0"><span lang="ko" className="text-xs text-indigo-deep">나의 서재</span><h1 className="mt-1 font-display text-2xl font-bold">{t.title}</h1><p className="mt-1 text-xs text-ink-soft">{locale === "en" ? "My purchased books" : "کتاب‌های خریداری‌شدهٔ من"}</p></div>
        <Image src="/ui-refresh/library.svg" width={170} height={140} alt="" className="h-[105px] w-auto shrink-0" />
      </section>

      {entries.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center">
          <Image src="/ui-refresh/library-empty.svg" width={170} height={142} alt="" className="h-[144px] w-auto" />
          <p className="mt-4 font-medium text-ink">{locale === "en" ? t.empty : "کتابخونه هنوز خالیه"}</p>
          <p className="mt-1 max-w-xs text-sm text-ink-soft">{locale === "en" ? t.emptyHint : "کتاب‌هایی که تهیه می‌کنی، بعد از تأیید خرید اینجا قرار می‌گیرن."}</p>
          <ButtonLink href="/shop/bookstore" variant="secondary" className="mt-6 w-auto! px-8">
            {t.browseCta}
          </ButtonLink>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {entries.map((entry) => (
            <LibraryCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
