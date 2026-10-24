"use client";

import { useMemo, useState } from "react";
import { BookstoreHeader } from "@/components/bookstore/BookstoreHeader";
import { BookstoreHero } from "@/components/bookstore/BookstoreHero";
import { CommunityBanner } from "@/components/bookstore/CommunityBanner";
import { SearchIcon } from "@/components/icons";
import { HorizontalScrollCard } from "@/components/shop/HorizontalScrollCard";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";
import { useI18n } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";
import type { ShopItem, ShopTab } from "./items";

const LANES: { key: ShopTab; label: "fourSkills" | "specialized" | "books" }[] = [
  { key: "four-skills", label: "fourSkills" },
  { key: "specialized", label: "specialized" },
  { key: "books", label: "books" },
];

function matchesQuery(item: ShopItem, q: string) {
  if (!q) return true;
  const hay = `${item.title} ${item.description ?? ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export function BookstoreBrowser({ items, locale, communityHref, adminPreview = false }: { items: ShopItem[]; locale: Locale; communityHref: string | null; adminPreview?: boolean }) {
  const { m } = useI18n();
  const t = m.bookstore.shop;
  const [query, setQuery] = useState("");
  const q = query.trim();
  const searching = q !== "";

  const visible = useMemo(() => items.filter((i) => matchesQuery(i, q)), [items, q]);
  const lanes = LANES.map((lane) => ({ ...lane, items: visible.filter((i) => i.tab === lane.key) })).filter((lane) => !searching || lane.items.length > 0);

  return (
    <div className="animate-fade-up">
      <BookstoreHeader backHref="/home" />

      <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.tagline}</p>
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
                <h2 className="font-display text-xl font-semibold text-ink" dir="auto">
                  {t.tabs[lane.label]}
                </h2>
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

      <CommunityBanner href={communityHref} />
    </div>
  );
}
