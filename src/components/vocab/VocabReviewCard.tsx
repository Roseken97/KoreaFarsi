import Link from "next/link";
import { homeArt } from "@/components/home/approved-home-art";
import { getVocabHub } from "@/lib/vocab/queries";

/** The vocabulary review's card on the home page and the planner: always shown, with how many words wait today. */
export async function VocabReviewCard({ locale, approvedHome = false }: { locale: string; approvedHome?: boolean }) {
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
  if (approvedHome) return (
    <Link href="/vocab" className="review">
      <span className="review-vocab-art" aria-hidden="true">
        <span className="review-v-card review-v-a" lang="ko" dir="ltr">가</span>
        <span className="review-v-card review-v-b" lang="ko" dir="ltr">책</span>
        <span className="review-v-loop" dangerouslySetInnerHTML={{ __html: homeArt.review }} /><i>✦</i>
      </span>
      <span className="review-content"><small lang="ko">어휘 복습</small><strong>{fa ? "مرور لغات" : "Vocabulary review"}</strong>
        <span className="review-line">{line}</span><span className="review-arrow">{fa ? "مرور واژگان ←" : "Review vocabulary →"}</span>
      </span>
    </Link>
  );
  return (
    <Link href="/vocab" className="group relative flex min-h-36 items-center justify-between gap-3 overflow-hidden rounded-hero border border-[#eceaf2] bg-white px-5 py-4 text-ink shadow-[0_12px_30px_#2e315115] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet">
      <span className="relative flex min-w-0 flex-col gap-1">
        <span lang="ko" dir="ltr" className="text-xs font-semibold tracking-wide text-violet">어휘 복습</span>
        <span className="font-display text-[20px] leading-tight font-bold">{fa ? "مرور لغات" : "Vocabulary review"}</span>
        <span className="text-[13px] leading-5 text-ink-soft">{line}</span>
        {d.signedIn && d.due > 0 && <span className="mt-1 w-fit rounded-full bg-violet-soft px-3 py-1 text-[12px] font-bold text-violet-deep">{fa ? "شروع مرور" : "Start"}</span>}
      </span>
      <span aria-hidden="true" className="relative grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-[#f0eefa] shadow-[0_8px_18px_#7562aa20] rotate-[-8deg]">
        <span className="absolute -end-3 -top-2 grid size-14 place-items-center rounded-xl border border-white bg-[#e6f8f3] text-xl text-[#4b9986] shadow-[0_7px_15px_#4b998622] rotate-[16deg]">↗</span>
        <span className="text-3xl text-violet">↔</span>
      </span>
    </Link>
  );
}
