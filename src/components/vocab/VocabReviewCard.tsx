import Link from "next/link";
import { getReviewData } from "@/lib/vocab/queries";

/** A short call to the vocabulary review (home, planner), shown once the learner has words in it. */
export async function VocabReviewCard({ locale }: { locale: string }) {
  const d = await getReviewData();
  if (!d.signedIn || (d.dueCount === 0 && d.learnedCount === 0)) return null;
  const fa = locale !== "en";
  const due = d.dueCount;
  return (
    <Link href="/vocab" className="flex items-center gap-4 rounded-card bg-[linear-gradient(120deg,#f3eaff,#ffe9f4)] p-4 shadow-soft transition hover:-translate-y-0.5">
      <span lang="ko" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/70 font-display text-[20px] font-black text-[#6a2fd6]">어</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[16px] font-bold text-ink">{fa ? "مرور واژگان" : "Vocabulary review"}</span>
        <span className="block text-[13px] text-ink-soft">
          {due > 0 ? (fa ? `${due} واژه منتظر مرور است` : `${due} words waiting`) : fa ? "امروز مروری نمانده" : "Nothing due today"}
        </span>
      </span>
      {due > 0 && <span className="rounded-full bg-[#6a2fd6] px-3 py-1 text-[13px] font-bold text-white">{fa ? "شروع" : "Start"}</span>}
    </Link>
  );
}
