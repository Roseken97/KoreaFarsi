"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { HubData } from "@/lib/vocab/types";
import { fa, GLASS, I, INK, RoundBtn, Ring, SOFT, TILE, VocabScreen } from "./ui";

/** Vocabulary review home (reference screen 1): hero, progress, four ways in, all words. */
export function VocabHub({ data }: { data: HubData }) {
  const pct = data.total ? Math.round((data.mastered / data.total) * 100) : 0;
  return (
    <VocabScreen>
      {/* hero: Seoul at blossom time (Rose's picture), the KoreaFarsi robot sitting on the progress card, the title */}
      <section className="relative -mx-4 -mt-5 h-[320px] overflow-hidden rounded-b-[36px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/vocab/seoul-blossom.webp" alt="" className="absolute inset-0 size-full object-cover object-[35%_50%]" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(42,40,80,0.45)_0%,transparent_32%,transparent_60%,rgba(52,48,96,0.85)_100%)]" />
        <div className="relative flex items-start justify-between px-4 pt-5">
          <RoundBtn href="/home" label="بازگشت"><I.back size={20} /></RoundBtn>
          <div className="text-center text-white drop-shadow">
            <h1 className="font-display text-[26px] font-extrabold">مرور لغات</h1>
            <p className="text-[13px] opacity-90" dir="ltr">Vocabulary Review</p>
          </div>
          <RoundBtn href="/planner" label="برنامه‌ریز"><I.calendar size={20} /></RoundBtn>
        </div>
      </section>

      {!data.signedIn ? (
        <p className={`p-6 text-center text-[14px] ${SOFT} ${GLASS}`}>برای مرور لغات وارد حساب شو.</p>
      ) : (
        <>
          {/* progress */}
          {/* the robot is anchored to the card itself, so it always sits exactly on its top edge */}
          <div className="relative -mt-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/vocab/robot.webp" alt="" className="pointer-events-none absolute start-3 bottom-[calc(100%-6px)] w-48 drop-shadow-[0_18px_24px_rgba(60,30,140,0.45)]" />
          <section className="relative z-10 flex items-center gap-4 rounded-[28px] bg-[linear-gradient(120deg,rgba(40,36,82,0.88),rgba(66,58,122,0.82))] p-4 shadow-[0_20px_40px_-22px_rgba(20,10,60,0.9)] ring-1 ring-white/15 backdrop-blur-md">
            <Ring pct={pct} track="rgba(255,255,255,0.18)" color="#a78bfa">
              <span className="text-[17px] font-extrabold text-white">{fa(pct)}٪</span>
            </Ring>
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-bold text-white">پیشرفت مرور</p>
              <p className="text-[13px] text-white/75">{fa(data.mastered)} از {fa(data.total)} لغت در حافظه‌ی بلندمدت</p>
            </div>
            <span className="text-[#a78bfa]"><I.chart size={28} /></span>
          </section>
          </div>

          {data.total === 0 && (
            <p className={`p-5 text-center text-[14px] leading-7 ${SOFT} ${GLASS}`}>وقتی درسی را تمام کنی، لغت‌هایش اینجا برای مرور می‌آیند.</p>
          )}

          {/* four ways in */}
          <section className="grid grid-cols-2 gap-3">
            <Tile href="/vocab/review?mode=today" color="text-[#ec4899]" icon={<span className="grid size-8 place-items-center rounded-full bg-[#ec4899] text-white"><I.play size={16} /></span>} title="مرور امروز" count={data.due} />
            <Tile href="/vocab/words?filter=scheduled" color="text-[#8b5cf6]" icon={<I.calendar size={30} />} title="مرور برنامه‌ریزی‌شده" count={data.scheduled} />
            <Tile href="/vocab/review?mode=hard" color="text-[#f59e0b]" icon={<I.star size={30} />} title="لغات دشوار" count={data.hard} />
            <Tile href="/vocab/review?mode=saved" color="text-[#6366f1]" icon={<I.bookmark size={30} />} title="لغات ذخیره‌شده" count={data.saved} />
          </section>

          <Link href="/vocab/words" className={`flex items-center gap-4 p-4 ${TILE}`}>
            <span className="grid size-12 place-items-center rounded-full bg-[linear-gradient(135deg,#a78bfa,#7c3aed)] text-white"><I.layers size={24} /></span>
            <span className="min-w-0 flex-1">
              <span className={`block text-[16px] font-bold ${INK}`}>همه لغات</span>
              <span className={`block text-[13px] ${SOFT}`}>دسته‌بندی و مدیریت</span>
            </span>
            <span className={SOFT}><I.next size={20} /></span>
          </Link>
        </>
      )}
    </VocabScreen>
  );
}

function Tile({ href, icon, title, count, color }: { href: string; icon: ReactNode; title: string; count: number; color: string }) {
  const empty = count === 0;
  return (
    <Link href={empty ? "#" : href} aria-disabled={empty} onClick={(e) => empty && e.preventDefault()} className={`flex flex-col items-center gap-2 px-3 py-5 text-center transition active:scale-[0.97] ${TILE} ${empty ? "opacity-60" : ""}`}>
      <span className={color}>{icon}</span>
      <span className={`text-[15px] font-bold ${INK}`}>{title}</span>
      <span className={`text-[13px] ${SOFT}`}>{fa(count)} لغت</span>
    </Link>
  );
}
