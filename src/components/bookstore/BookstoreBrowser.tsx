"use client";

import { useMemo, useState, type ComponentType, type SVGProps } from "react";
import {
  BooksStackIcon,
  HangulIcon,
  LayersIcon,
  PencilIcon,
  PlannerIcon,
  TagIcon,
} from "@/components/icons";
import type { Collection, Product } from "@/lib/bookstore/types";
import { useI18n } from "@/lib/i18n/client";
import { BookstoreHeader } from "./BookstoreHeader";
import { BookstoreHero } from "./BookstoreHero";
import { BundleCard } from "./BundleCard";
import { CommunityBanner } from "./CommunityBanner";
import { ProductCard } from "./ProductCard";

type CollectionTab = "all" | Collection;
type FilterTab = "all" | "pdf" | "physical" | "bundles" | "coming";

const COLLECTION_TABS: { key: CollectionTab; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { key: "all", Icon: BooksStackIcon },
  { key: "alphabet", Icon: HangulIcon },
  { key: "four_skills", Icon: LayersIcon },
  { key: "workbook", Icon: PencilIcon },
  { key: "planner", Icon: PlannerIcon },
  { key: "merch", Icon: TagIcon },
];
const FILTER_TABS: FilterTab[] = ["all", "pdf", "physical", "bundles", "coming"];

function matchesFilter(p: Product, f: FilterTab) {
  switch (f) {
    case "pdf":
      return p.format.includes("pdf");
    case "physical":
      return p.format.includes("physical");
    case "bundles":
      return p.category === "bundle";
    case "coming":
      return p.is_coming_soon;
    default:
      return true;
  }
}

function matchesQuery(p: Product, q: string) {
  if (!q) return true;
  const hay = [p.title, p.title_en, p.description, p.description_en].join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export function BookstoreBrowser({ products, communityHref }: { products: Product[]; communityHref: string | null }) {
  const { m } = useI18n();
  const t = m.bookstore;
  const [collection, setCollection] = useState<CollectionTab>("all");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const browsing = collection !== "all" || filter !== "all" || query.trim() !== "";

  const results = useMemo(
    () =>
      products.filter(
        (p) => (collection === "all" || p.collection === collection) && matchesFilter(p, filter) && matchesQuery(p, query.trim()),
      ),
    [products, collection, filter, query],
  );

  // Default (unfiltered) view follows the sketch: Featured → Popular Bundles → the rest.
  const featured = products.filter((p) => p.is_featured && p.category !== "bundle");
  const bundles = products.filter((p) => p.category === "bundle");
  const more = products.filter((p) => !p.is_featured && p.category !== "bundle");

  return (
    <div className="animate-fade-up">
      <BookstoreHeader
        backHref="/home"
        query={query}
        onQueryChange={setQuery}
        searchOpen={searchOpen}
        onSearchOpenChange={setSearchOpen}
      />

      <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.tagline}</p>

      <BookstoreHero kicker={t.hero.kicker} title={t.hero.title} cta={t.hero.cta} />

      {/* Category tabs */}
      <nav id="catalog" className="-mx-4 mt-6 scroll-mt-6 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ul className="flex gap-3" role="tablist" aria-label={t.title}>
          {COLLECTION_TABS.map(({ key, Icon }) => {
            const active = collection === key;
            return (
              <li key={key}>
                <button
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCollection(key)}
                  className="flex w-20 flex-col items-center gap-1.5 text-center"
                >
                  <span
                    className={`grid size-14 place-items-center rounded-2xl border transition ${
                      active ? "border-violet bg-violet text-white" : "border-line bg-surface text-ink-soft hover:text-ink"
                    }`}
                  >
                    <Icon width={24} height={24} />
                  </span>
                  <span className={`text-[11px] leading-tight font-medium ${active ? "text-ink" : "text-ink-soft"}`}>
                    {t.collections[key]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Filter chips */}
      <div className="-mx-4 mt-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex gap-2" role="radiogroup" aria-label={t.filters.label}>
          {FILTER_TABS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                role="radio"
                aria-checked={active}
                onClick={() => setFilter(f)}
                className={`rounded-full border px-4 py-2 text-[13px] font-medium whitespace-nowrap transition ${
                  active ? "border-blush bg-blush text-white" : "border-line bg-surface text-ink-soft hover:text-ink"
                }`}
              >
                {t.filters[f]}
              </button>
            );
          })}
        </div>
      </div>

      {products.length === 0 ? (
        <p className="mt-10 rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{t.emptyCatalog}</p>
      ) : browsing ? (
        <section className="mt-6">
          {results.length === 0 ? (
            <p className="rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{t.empty}</p>
          ) : (
            <ProductGrid products={results} />
          )}
        </section>
      ) : (
        <>
          {featured.length > 0 && (
            <Section title={t.featured}>
              <ProductGrid products={featured} />
            </Section>
          )}
          {bundles.length > 0 && (
            <Section title={t.bundles}>
              <div className="grid gap-4">
                {bundles.map((p) => (
                  <BundleCard key={p.id} product={p} />
                ))}
              </div>
            </Section>
          )}
          {more.length > 0 && (
            <Section title={t.allProducts}>
              <ProductGrid products={more} />
            </Section>
          )}
        </>
      )}

      <CommunityBanner href={communityHref} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {products.map((p) => (p.category === "bundle" ? <div key={p.id} className="col-span-2"><BundleCard product={p} /></div> : <ProductCard key={p.id} product={p} />))}
    </div>
  );
}
