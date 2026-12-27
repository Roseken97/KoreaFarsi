import type { Course } from "@/lib/courses/types";
import { compareAtFor, isPurchasable, priceFor, titles, descriptionOf, type Product, type Format } from "@/lib/bookstore/types";
import type { Locale } from "@/lib/i18n/config";

export type ShopTab = "four-skills" | "specialized" | "books";

/**
 * Where the shop is shown. "app": product and checkout pages of the app. "site": the website's own product page
 * (/shop/<slug>, which has its purchase form), and owned courses point to the app's install page, because
 * courses are taken in the app.
 */
export type ShopTarget = "app" | "site";

export type ShopItem = {
  id: string;
  tab: ShopTab;
  title: string;
  description: string | null;
  level?: string | null;
  image: string | null;
  video?: string | null;
  price: number | null;
  compareAt: number | null;
  isNew: boolean;
  /** "buy" opens the product page; "start" opens the owned course; "soon" is a disabled card. */
  action: "buy" | "view" | "start" | "soon" | "preview";
  href: string | null;
  detailHref?: string | null;
  cart?: { slug: string; format: Format };
  /** Switched off for regular users; only an admin gets these (shown with a Hidden tag). */
  hidden: boolean;
};

export const SHOP_LANES: { key: ShopTab; label: "fourSkills" | "specialized" | "books" }[] = [
  { key: "four-skills", label: "fourSkills" },
  { key: "specialized", label: "specialized" },
  { key: "books", label: "books" },
];

/** Every word of the search has to appear in the title or description. */
export function matchesQuery(item: ShopItem, q: string) {
  if (!q) return true;
  const hay = `${item.title} ${item.description ?? ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

const NEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function isNewProduct(p: Product | undefined) {
  if (!p?.created_at) return false;
  return Date.now() - new Date(p.created_at).getTime() < NEW_WINDOW_MS;
}

/** Cheapest format's price and its struck-through original (if any). */
function pricing(p: Product) {
  if (!p.format.length) return { price: p.price, compareAt: compareAtFor(p, "pdf") };
  const cheapest = p.format.reduce((a, b) => (priceFor(p, b) < priceFor(p, a) ? b : a));
  return { price: priceFor(p, cheapest), compareAt: compareAtFor(p, cheapest) };
}

export function courseItem(course: Course, product: Product | undefined, owned: boolean, locale: Locale, target: ShopTarget = "app"): ShopItem {
  const en = locale === "en";
  const base = {
    id: course.id,
    tab: course.category === "specialized" ? ("specialized" as const) : ("four-skills" as const),
    title: en ? course.title_en || course.title : course.title,
    description: en ? course.description_en || course.description : course.description,
    level: course.level,
    image: course.cover_image_url,
    video: course.cover_video_url,
    detailHref: target === "app" ? `/courses/${course.slug}` : product ? `/shop/${product.slug}` : null,
  };
  // Coming Soon is public: show the card/details, but keep purchase disabled.
  const hidden = !course.is_available || Boolean(product && !product.is_available && !product.is_coming_soon);
  const { price, compareAt } = product ? pricing(product) : { price: null, compareAt: null };
  const site = target === "site";
  if (hidden) return { ...base, price, compareAt, isNew: false, action: "preview", href: site ? (product ? `/shop/${product.slug}` : null) : `/courses/${course.slug}`, hidden };
  if (owned) return { ...base, price: null, compareAt: null, isNew: false, action: "start", href: site ? "/app" : `/courses/${course.slug}`, hidden };
  if (!product || !isPurchasable(product)) return { ...base, price: null, compareAt: null, isNew: false, action: "soon", href: null, hidden };
  return { ...base, price, compareAt, isNew: isNewProduct(product), action: "buy", href: site ? `/shop/${product.slug}` : `/shop/checkout/${product.slug}`, hidden };
}

export function bookItem(product: Product, locale: Locale, target: ShopTarget = "app"): ShopItem {
  const { price, compareAt } = pricing(product);
  const purchasable = isPurchasable(product);
  // Coming Soon is public: show the card/details, but keep purchase disabled.
  const hidden = !product.is_available && !product.is_coming_soon;
  return {
    id: product.id,
    tab: "books",
    title: titles(product, locale).primary,
    description: descriptionOf(product, locale),
    level: product.level,
    image: product.cover_image_url,
    video: product.cover_video_url,
    detailHref: target === "app" && (purchasable || hidden) ? `/bookstore/${product.slug}` : null,
    cart: target === "app" && purchasable && !hidden && product.format.length === 1 ? { slug: product.slug, format: product.format[0] } : undefined,
    price: purchasable || hidden ? price : null,
    compareAt: purchasable || hidden ? compareAt : null,
    isNew: isNewProduct(product),
    action: hidden ? "preview" : purchasable ? "view" : "soon",
    href: hidden || purchasable ? `${target === "site" ? "/shop" : "/bookstore"}/${product.slug}` : null,
    hidden,
  };
}
