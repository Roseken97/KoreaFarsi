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

  const [{ m }, entries] = await Promise.all([getMessages(), getMyLibrary()]);
  const t = m.library;

  return (
    <div className="animate-fade-up">
      <PageHeader />
      <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.subtitle}</p>

      {entries.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center">
          <span className="grid size-24 place-items-center rounded-[28px] bg-[radial-gradient(circle_at_30%_20%,#fff,#e6eafb_70%,#dce4f7)] text-violet shadow-[0_16px_30px_#6577c328,inset_0_2px_3px_#fff]" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="58" height="58" fill="none"><path d="M7 17a5 5 0 0 1 5-5h15l6 7h19a5 5 0 0 1 5 5v25a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6V17Z" fill="#ffffff99" stroke="#9caeec" strokeWidth="2"/><path d="M7 29h50v20a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6V29Z" fill="#bfd0f488" stroke="#9caeec" strokeWidth="2"/></svg>
          </span>
          <p className="mt-4 font-medium text-ink">{t.empty}</p>
          <p className="mt-1 max-w-xs text-sm text-ink-soft">{t.emptyHint}</p>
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
