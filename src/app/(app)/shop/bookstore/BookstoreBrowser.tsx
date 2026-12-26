"use client";

import { useMemo, useState, type ReactNode } from "react";
import { BookstoreHeader } from "@/components/bookstore/BookstoreHeader";
import { BookstoreHero } from "@/components/bookstore/BookstoreHero";
import { CommunityBanner } from "@/components/bookstore/CommunityBanner";
import { SearchIcon } from "@/components/icons";
import { HorizontalScrollCard } from "@/components/shop/HorizontalScrollCard";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";
import { useI18n } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";
import { SHOP_LANES, matchesQuery, type ShopItem } from "@/lib/bookstore/shop-items";

export function BookstoreBrowser({ items, locale, communityHref, adminPreview = false, miniPlansSection }: { items: ShopItem[]; locale: Locale; communityHref: string | null; adminPreview?: boolean; miniPlansSection?: ReactNode }) {
  const { m } = useI18n();
  const t = m.bookstore.shop;
  const [query, setQuery] = useState("");
  const q = query.trim();
  const searching = q !== "";

  const visible = useMemo(() => items.filter((i) => matchesQuery(i, q)), [items, q]);
  const lanes = SHOP_LANES.map((lane) => ({ ...lane, items: visible.filter((i) => i.tab === lane.key) })).filter((lane) => !searching || lane.items.length > 0);

  return (
    <div className="animate-fade-up">
      <BookstoreHeader backHref="/home" title={t.title} />

      <p lang="ko" dir="ltr" className="text-[11px] font-semibold text-[#ad527e]">코리아파르시 상점</p>
      <h1 className="mt-1 font-display text-xl font-bold text-ink">{locale === "fa" ? "فروشگاه کوریافارسی" : "KoreaFarsi Shop"}</h1>
      <p className="mt-1 text-xs text-ink-soft">{t.tagline}</p>
      {adminPreview && <p className="mt-3 rounded-field border border-dashed border-ink/30 bg-cream-deep px-3 py-2 text-[13px] leading-6 text-ink-soft">{t.adminNote}</p>}

      <BookstoreHero kicker={t.hero.kicker} title={t.hero.title} cta={t.hero.cta} />

      <div id="catalog" className="relative mt-6 scroll-mt-6">
        <SearchIcon width={18} height={18} className="pointer-events-none absolute inset-y-0 start-4 my-auto text-ink-faint" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.search}
          className="h-12 w-full rounded-full border border-line bg-surface ps-11 pe-4 text-sm shadow-soft outline-none focus:border-teal focus:ring-4 focus:ring-teal/15"
        />
      </div>

      {searching && lanes.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{t.noResults}</p>
      ) : (
        lanes.map((lane) => (
          <section key={lane.key} className="mt-8">
            {lane.items.length === 0 ? (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink" dir="auto">{t.tabs[lane.label]}</h2>
                <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.laneEmpty}</p>
              </div>
            ) : (
              <HorizontalScrollContainer title={t.tabs[lane.label]}>
                {lane.items.map((item) => (
                  <HorizontalScrollCard
                    key={item.id}
                    title={item.title}
                    description={item.description}
                    image={item.image}
                    video={item.video}
                    price={item.price}
                    compareAt={item.compareAt}
                    category={item.tab === "books" ? undefined : item.tab}
                    isNew={item.isNew}
                    hidden={item.hidden}
                    actionLabel={t[item.action]}
                    actionHref={item.href}
                    locale={locale}
                  />
                ))}
              </HorizontalScrollContainer>
            )}
          </section>
        ))
      )}

      {miniPlansSection}

      <CommunityBanner href={communityHref} />
    </div>
  );
}
