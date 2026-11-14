"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SearchIcon } from "@/components/icons";
import { CoverMedia } from "@/components/media/CoverMedia";
import { SHOP_LANES, matchesQuery, type ShopItem } from "@/lib/bookstore/shop-items";
import { fmt, formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { formatPrice, formatAmount } from "@/lib/bookstore/format";

/**
 * The website shop's catalogue: the same search and three lanes as the app's shop (four-skills courses, specialized
 * courses, books), on the website's dark glass look. Each lane scrolls sideways.
 */
export function SiteShopBrowser({ items, locale }: { items: ShopItem[]; locale: Locale }) {
  const { m } = useI18n();
  const t = m.bookstore.shop;
  const [query, setQuery] = useState("");
  const q = query.trim();
  const searching = q !== "";
  const visible = useMemo(() => items.filter((i) => matchesQuery(i, q)), [items, q]);
  const lanes = SHOP_LANES.map((lane) => ({ ...lane, items: visible.filter((i) => i.tab === lane.key) })).filter((lane) => !searching || lane.items.length > 0);

  return (
    <div id="catalog" className="scroll-mt-6">
      <div className="relative">
        <SearchIcon width={18} height={18} className="pointer-events-none absolute inset-y-0 start-4 my-auto text-[#A99FC4]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.search}
          className="h-13 w-full rounded-full border border-white/15 bg-white/[0.06] ps-11 pe-4 text-[15px] text-white placeholder:text-[#A99FC4] outline-none backdrop-blur-md focus:border-[#6FF3EE]/60 focus:ring-4 focus:ring-[#6FF3EE]/15"
        />
      </div>

      {searching && lanes.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center text-[#C9BEE3]">{t.noResults}</p>
      ) : (
        lanes.map((lane) => (
          <section key={lane.key} className="mt-10">
            <h2 className="m-0 mb-4 text-xl font-black text-white">{t.tabs[lane.label]}</h2>
            {lane.items.length === 0 ? (
              <p className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center text-[15px] text-[#C9BEE3]">{t.laneEmpty}</p>
            ) : (
              <ul className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:-mx-6 sm:px-6">
                {lane.items.map((item) => (
                  <li key={item.id} className="w-56 shrink-0 snap-start sm:w-60">
                    <SiteShopCard item={item} locale={locale} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}

function SiteShopCard({ item, locale }: { item: ShopItem; locale: Locale }) {
  const { m } = useI18n();
  const t = m.bookstore.shop;
  const hasPrice = typeof item.price === "number";
  const discount = hasPrice && item.compareAt && item.compareAt > item.price! ? Math.round((1 - item.price! / item.compareAt) * 100) : 0;
  const category = item.tab === "specialized" ? t.categories.specialized : item.tab === "four-skills" ? t.categories.fourSkills : null;
  const body = (
    <>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-gradient-to-br from-[#B79CFF]/30 to-[#2FE6E0]/20">
        <CoverMedia image={item.image} video={item.video} sizes="240px" />
        {(item.hidden || item.isNew || discount > 0) && (
          <div className="absolute start-2 top-2 flex flex-wrap gap-1">
            {item.hidden && <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#1C1336]">{t.hidden}</span>}
            {item.isNew && <span className="rounded-full bg-[#B79CFF] px-2 py-0.5 text-[11px] font-extrabold text-[#1C1336]">{t.new}</span>}
            {discount > 0 && <span className="rounded-full bg-[#FF8FC7] px-2 py-0.5 text-[11px] font-extrabold text-[#1C1336]">{fmt(t.off, { n: formatNumber(discount, locale) })}</span>}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        {category && <span className="text-xs font-bold text-[#FF8FC7]">{category}</span>}
        <h3 className="m-0 line-clamp-2 text-[16px] leading-snug font-extrabold text-white" dir="auto">
          {item.title}
        </h3>
        {item.description && (
          <p className="m-0 line-clamp-2 text-[13px] leading-6 text-[#A99FC4]" dir="auto">
            {item.description}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          {hasPrice ? (
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[15px] font-extrabold text-[#6FF3EE]">
                {formatPrice(item.price!, locale, m)}
              </span>
              {discount > 0 && <span className="text-xs text-[#A99FC4] line-through">{formatAmount(item.compareAt!, locale)}</span>}
            </span>
          ) : (
            <span />
          )}
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${item.href ? "bg-white/90 text-[#1C1336]" : "bg-white/10 text-[#A99FC4]"}`}>{t[item.action]}</span>
        </div>
      </div>
    </>
  );
  const cls = `flex h-full flex-col gap-3 rounded-[28px] border bg-white/[0.04] p-3.5 ${item.hidden ? "border-dashed border-white/40" : "border-white/10"}`;
  return item.href ? (
    <Link href={item.href} className={`${cls} transition hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.07]`}>
      {body}
    </Link>
  ) : (
    <div aria-disabled="true" className={`${cls} opacity-80`}>
      {body}
    </div>
  );
}
