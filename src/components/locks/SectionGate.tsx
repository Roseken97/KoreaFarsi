import Link from "next/link";
import type { ReactNode } from "react";
import { LockIcon } from "@/components/icons";
import { getMessages } from "@/lib/i18n/server";
import { sectionBlock } from "@/lib/locks/server";
import type { LockKey } from "@/lib/locks/sections";

/**
 * Wraps a section's pages (from its layout). When the admin has locked the section, learners see a short "closed for
 * now" screen instead; admins still see the pages, with a small pill saying it's locked for everyone else.
 */
export async function SectionGate({ section, children }: { section: LockKey; children: ReactNode }) {
  const block = await sectionBlock(section);
  if (!block) return children;
  const { locale } = await getMessages();
  const fa = locale !== "en";

  if (block.admin) {
    return (
      <>
        <Link
          href="/admin/locks"
          className="fixed top-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink/90 px-3 py-1.5 text-[12px] font-semibold text-white shadow-lift backdrop-blur"
        >
          <LockIcon width={13} height={13} />
          {fa ? "این بخش برای کاربران قفل است" : "Locked for learners"}
        </Link>
        {children}
      </>
    );
  }

  return (
    <div dir={fa ? "rtl" : "ltr"} className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-indigo-soft text-indigo-deep shadow-soft">
        <LockIcon width={34} height={34} />
      </span>
      <h1 className="mt-5 font-display text-xl font-bold text-ink">{fa ? "این بخش فعلاً در دسترس نیست" : "This section is closed for now"}</h1>
      <p className="mt-2 text-sm leading-7 text-ink-soft">
        {block.lock.message || (fa ? "در حال به‌روزرسانی این بخش هستیم. به‌زودی دوباره باز می‌شود." : "We're updating this section. It will be back soon.")}
      </p>
      <Link href="/home" className="mt-6 rounded-full bg-violet px-6 py-2.5 text-sm font-semibold text-white shadow-soft">
        {fa ? "بازگشت به خانه" : "Back to home"}
      </Link>
    </div>
  );
}
