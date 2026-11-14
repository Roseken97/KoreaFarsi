import type { Locale, Messages } from "@/lib/i18n/config";

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/**
 * An amount with its thousands and millions split by commas: "1,250,000" / "۱,۲۵۰,۰۰۰".
 * Done by hand rather than with Intl, so every browser shows the same comma (fa-IR's own separator "٬" is easy to miss
 * and some fonts don't draw it).
 */
export function formatAmount(amount: number, locale: Locale) {
  const n = Math.round(Number(amount) || 0);
  const grouped = Math.abs(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const text = locale === "fa" ? grouped.replace(/\d/g, (d) => FA_DIGITS[Number(d)]) : grouped;
  return n < 0 ? `-${text}` : text;
}

/** "1,250,000 Toman" / "۱,۲۵۰,۰۰۰ تومان". All prices are stored in Toman (currency 'IRT'). */
export function formatPrice(amount: number, locale: Locale, m?: Messages) {
  const unit = locale === "fa" ? "تومان" : (m?.bookstore.currency ?? "Toman");
  return `${formatAmount(amount, locale)} ${unit}`;
}

export function levelLabel(level: string | null, m: Messages) {
  if (!level) return null;
  return m.bookstore.levels[level] ?? level;
}
