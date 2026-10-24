"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { HorizontalScrollCard } from "@/components/shop/HorizontalScrollCard";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";
import type { ShopItem, ShopTab } from "./items";

const TABS: { key: ShopTab; label: "fourSkills" | "specialized" | "books" }[] = [
  { key: "four-skills", label: "fourSkills" },
  { key: "specialized", label: "specialized" },
  { key: "books", label: "books" },
];

export function BookstoreBrowser({ items, locale }: { items: ShopItem[]; locale: Locale }) {
  const { m } = useI18n();
  const t = m.bookstore.shop;
  const [active, setActive] = useState<ShopTab>("four-skills");
  const visible = items.filter((i) => i.tab === active);

  return (
    <div className="mt-6 space-y-6">
      <div className="flex gap-2 border-b border-line" role="tablist">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            role="tab"
            aria-selected={active === key}
            onClick={() => setActive(key)}
            className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium transition ${active === key ? "border-ink text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
            dir="auto"
          >
            {t.tabs[label]}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <HorizontalScrollContainer>
          {visible.map((item) => (
            <HorizontalScrollCard
              key={item.id}
              title={item.title}
              description={item.description}
              image={item.image}
              price={item.price}
              compareAt={item.compareAt}
              category={item.tab === "books" ? undefined : item.tab}
              isNew={item.isNew}
              actionLabel={t[item.action === "buy" ? "buy" : item.action === "view" ? "view" : item.action === "start" ? "start" : "soon"]}
              actionHref={item.href}
              locale={locale}
            />
          ))}
        </HorizontalScrollContainer>
      )}
    </div>
  );
}
