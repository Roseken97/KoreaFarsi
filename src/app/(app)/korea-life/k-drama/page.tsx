import type { Metadata } from "next";
import { VideoIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "K-Drama | HaruKorea" };

export default async function KDramaPage() {
  const { locale } = await getMessages();
  const en = locale === "en";
  return (
    <main dir={en ? "ltr" : "rtl"} className="animate-fade-up space-y-5">
      <SubPageHeader title="K-Drama" backHref="/korea-life" backLabel="HaruKorea" />
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#fff4f6] via-[#fcebf4] to-[#efc3dd] p-6 text-ink shadow-soft">
        <div className="relative z-10 max-w-xs">
          <p lang="ko" dir="ltr" className="text-sm font-semibold text-[#ad527e]">한국 드라마</p>
          <h1 className="mt-2 text-2xl font-extrabold">{en ? "Learn Korean with K-Drama" : "کره‌ای رو با کی‌دراما یاد بگیر"}</h1>
          <p className="mt-3 text-sm leading-7 text-ink-soft">{en ? "Series, selected dialogue, and language notes." : "سریال‌ها، دیالوگ‌های منتخب و نکته‌های زبانی."}</p>
        </div>
        <span aria-hidden="true" className="absolute -bottom-5 -end-3 grid size-32 rotate-[-8deg] place-items-center rounded-[32px] border-[9px] border-[#9e638b] bg-[#fff7fb] text-[#ad527e] shadow-[0_15px_25px_#8f527f38]">
          <VideoIcon width={56} height={56} />
        </span>
      </section>
      <section className="rounded-3xl border border-line bg-white p-8 text-center shadow-soft">
        <VideoIcon width={32} height={32} className="mx-auto text-[#ad527e]" />
        <p className="mt-3 text-sm text-ink-soft">{en ? "No K-Drama content is available yet." : "هنوز محتوایی برای کی‌دراما منتشر نشده."}</p>
      </section>
    </main>
  );
}
