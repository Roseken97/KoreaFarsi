"use client";

import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { fmt, formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

interface HorizontalScrollCardProps {
  title: string;
  description?: string | null;
  image?: string | null;
  /** Current price in Toman; omit to hide the price row (e.g. already-owned courses). */
  price?: number | null;
  /** Original price in Toman; when higher than `price` it is struck through and a discount tag is shown. */
  compareAt?: number | null;
  category?: "four-skills" | "specialized";
  isNew?: boolean;
  actionLabel: string;
  /** null renders a disabled button (coming soon). */
  actionHref: string | null;
  locale: Locale;
}

export function HorizontalScrollCard({
  title,
  description,
  image,
  price,
  compareAt,
  category,
  isNew,
  actionLabel,
  actionHref,
  locale,
}: HorizontalScrollCardProps) {
  const { m } = useI18n();
  const t = m.bookstore.shop;
  const hasPrice = typeof price === "number";
  const discount = hasPrice && compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  const categoryLabel = category === "specialized" ? t.categories.specialized : category === "four-skills" ? t.categories.fourSkills : null;

  return (
    <div className="relative flex w-64 shrink-0 flex-col overflow-hidden rounded-2xl bg-surface shadow-soft transition hover:shadow-lift">
      {image ? (
        <div className="relative h-40 w-full overflow-hidden bg-cream-deep">
          <Image src={image} alt="" fill sizes="256px" className="object-cover" />
        </div>
      ) : (
        <div className="h-40 w-full bg-gradient-to-br from-blush-soft to-sage-soft" />
      )}

      {(isNew || discount > 0) && (
        <div className="absolute start-3 top-3 flex gap-2">
          {isNew && <span className="rounded-full bg-clay-deep px-2 py-1 text-xs font-semibold text-white">{t.new}</span>}
          {discount > 0 && (
            <span className="rounded-full bg-gold-deep px-2 py-1 text-xs font-semibold text-white">{fmt(t.off, { n: formatNumber(discount, locale) })}</span>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 p-4">
        {categoryLabel && (
          <span className="inline-block self-start rounded-full bg-cream-deep px-2.5 py-1 text-xs font-semibold text-ink-faint">{categoryLabel}</span>
        )}
        <h3 className="line-clamp-2 text-sm leading-tight font-semibold text-ink" dir="auto">
          {title}
        </h3>
        {description && (
          <p className="line-clamp-2 text-xs text-ink-soft" dir="auto">
            {description}
          </p>
        )}

        <div className="mt-auto flex flex-col gap-3">
          {hasPrice && (
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold text-ink">
                {formatNumber(price, locale)} {m.bookstore.currency}
              </span>
              {discount > 0 && <span className="text-xs text-ink-soft line-through">{formatNumber(compareAt!, locale)}</span>}
            </div>
          )}
          {actionHref ? (
            <ButtonLink href={actionHref} className="w-full! py-2 text-sm">
              {actionLabel}
            </ButtonLink>
          ) : (
            <span aria-disabled="true" className="block w-full cursor-not-allowed rounded-full bg-line py-2 text-center text-sm font-medium text-ink-faint">
              {actionLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
