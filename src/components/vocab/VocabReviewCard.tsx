import Link from "next/link";
import { getVocabHub } from "@/lib/vocab/queries";

/** The vocabulary review's card on the home page and the planner: always shown, with how many words wait today. */
export async function VocabReviewCard({ locale }: { locale: string }) {
  const d = await getVocabHub();
  const fa = locale !== "en";
  const n = (x: number) => x.toLocaleString(fa ? "fa-IR" : "en-US");
  const line = !d.signedIn
    ? fa ? "برای مرور لغت‌هایت وارد حساب شو" : "Sign in to review your words"
    : d.due > 0
      ? fa ? `${n(d.due)} لغت امروز منتظر مرور است` : `${n(d.due)} words to review today`
      : d.total > 0
        ? fa ? `امروز مروری نمانده · ${n(d.total)} لغت در برنامه` : `Nothing due today · ${n(d.total)} words`
        : fa ? "لغت‌های درس‌هایی که تمام می‌کنی اینجا مرور می‌شوند" : "Words from the lessons you finish are reviewed here";
  return (
    <Link href="/vocab" className="group relative block h-36 overflow-hidden rounded-hero shadow-[0_18px_36px_-20px_rgba(76,52,170,0.7)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/vocab/seoul-blossom.webp" alt="" className="absolute inset-0 size-full object-cover object-[30%_40%] transition-transform duration-700 group-hover:scale-105" />
      <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(40,20,110,0.78)_0%,rgba(80,50,170,0.45)_55%,transparent_100%)] rtl:bg-[linear-gradient(270deg,rgba(40,20,110,0.78)_0%,rgba(80,50,170,0.45)_55%,transparent_100%)]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/vocab/robot.webp" alt="" className="absolute end-2 -bottom-1 w-32 drop-shadow-[0_10px_16px_rgba(30,10,80,0.5)]" />
      <span className="relative flex h-full max-w-[64%] flex-col justify-center gap-1 px-5 text-white">
        <span lang="ko" className="text-xs font-semibold tracking-wide opacity-85">어휘 복습</span>
        <span className="font-display text-[20px] leading-tight font-extrabold">{fa ? "مرور لغات" : "Vocabulary review"}</span>
        <span className="text-[13px] leading-5 opacity-90">{line}</span>
        {d.signedIn && d.due > 0 && <span className="mt-1 w-fit rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#6d28d9]">{fa ? "شروع مرور" : "Start"}</span>}
      </span>
    </Link>
  );
}
