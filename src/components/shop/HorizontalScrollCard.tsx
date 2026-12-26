"use client";

import { CoverMedia } from "@/components/media/CoverMedia";
import { ButtonLink } from "@/components/ui/Button";
import { fmt, formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { formatPrice, formatAmount } from "@/lib/bookstore/format";

interface HorizontalScrollCardProps {
  title: string;
  description?: string | null;
  image?: string | null;
  video?: string | null;
  /** Current price in Toman; omit to hide the price row (e.g. already-owned courses). */
  price?: number | null;
  /** Original price in Toman; when higher than `price` it is struck through and a discount tag is shown. */
  compareAt?: number | null;
  category?: "four-skills" | "specialized";
  isNew?: boolean;
  /** Admin preview of an item that is switched off for users. */
  hidden?: boolean;
  actionLabel: string;
  /** null renders a disabled button (coming soon). */
  actionHref: string | null;
  locale: Locale;
}

export function HorizontalScrollCard({
  title,
  description,
  image,
  video,
  price,
  compareAt,
  category,
  isNew,
  hidden,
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
    <div className={`relative flex w-44 shrink-0 flex-col overflow-hidden rounded-2xl bg-surface shadow-soft transition hover:shadow-lift ${hidden ? "outline-2 -outline-offset-2 outline-dashed outline-ink/40" : ""}`}>
      {image || video ? (
        <div className="relative h-28 w-full overflow-hidden bg-cream-deep">
          <CoverMedia image={image} video={video} sizes="176px" />
        </div>
      ) : (
        <div className="h-28 w-full bg-gradient-to-br from-blush-soft to-sage-soft" />
      )}

      {(isNew || discount > 0 || hidden) && (
        <div className="absolute start-2 top-2 flex gap-1.5">
          {hidden && <span className="rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-white">{t.hidden}</span>}
          {isNew && <span className="rounded-full bg-clay-deep px-1.5 py-0.5 text-[10px] font-semibold text-white">{t.new}</span>}
          {discount > 0 && (
            <span className="rounded-full bg-gold-deep px-1.5 py-0.5 text-[10px] font-semibold text-white">{fmt(t.off, { n: formatNumber(discount, locale) })}</span>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-2 p-3">
        {categoryLabel && (
          <span className="inline-block self-start rounded-full bg-cream-deep px-2 py-0.5 text-[10px] font-semibold text-ink-faint">{categoryLabel}</span>
        )}
        <h3 className="line-clamp-2 text-[13px] leading-snug font-semibold text-ink" dir="auto">
          {title}
        </h3>
        {description && (
          <p className="line-clamp-2 text-[11px] leading-4 text-ink-soft" dir="auto">
            {description}
          </p>
        )}

        <div className="mt-auto flex flex-col gap-2">
          {hasPrice && (
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[13px] font-bold text-ink">
                {formatPrice(price, locale, m)}
              </span>
              {discount > 0 && <span className="text-[11px] text-ink-soft line-through">{formatAmount(compareAt!, locale)}</span>}
            </div>
          )}
          {actionHref ? (
            <ButtonLink href={actionHref} className="h-9! w-full! text-[13px]">
              {actionLabel}
            </ButtonLink>
          ) : (
            <span aria-disabled="true" className="block w-full cursor-not-allowed rounded-full bg-line py-2 text-center text-[13px] font-medium text-ink-faint">
              {actionLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
