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
    <article className={`relative flex w-[min(82vw,285px)] shrink-0 snap-start flex-col overflow-hidden rounded-[25px] border border-line bg-white shadow-soft transition hover:shadow-lift ${hidden ? "outline-2 -outline-offset-2 outline-dashed outline-ink/40" : ""}`}>
      <div className="grid min-h-[132px] grid-cols-[minmax(0,1fr)_106px]">
        <div className="col-start-1 row-start-1 flex min-w-0 flex-col justify-center gap-1 p-3">
          {categoryLabel && <span className="self-start text-[10px] font-bold text-violet-deep">{categoryLabel}</span>}
          <h3 className="line-clamp-2 text-[13px] leading-[1.55] font-extrabold text-ink" dir="auto">{title}</h3>
          {description && <p className="line-clamp-2 text-[10.5px] leading-[1.6] text-ink-soft" dir="auto">{description}</p>}
          {hasPrice && <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-start">
            <strong className="text-[13px] text-ink">{formatPrice(price, locale, m)}</strong>
            {discount > 0 && <small className="text-[10px] text-ink-soft line-through">{formatAmount(compareAt!, locale)}</small>}
          </div>}
        </div>
        <div className="relative col-start-2 row-start-1 overflow-hidden bg-gradient-to-br from-blush-soft to-sage-soft">
          {image || video ? <CoverMedia image={image} video={video} sizes="106px" className="object-cover" /> : <div className="absolute inset-0 grid place-items-center text-3xl text-violet/40">✦</div>}
          <svg aria-hidden="true" className="absolute inset-y-0 -start-px h-full w-[37px] text-white" viewBox="0 0 37 132" preserveAspectRatio="none"><path d="M0 0H37C8 25 8 107 37 132H0Z" fill="currentColor" /></svg>
        </div>
      </div>
      {(isNew || discount > 0 || hidden) && <div className="absolute start-2 top-2 flex gap-1.5">
        {hidden && <span className="rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-white">{t.hidden}</span>}
        {isNew && <span className="rounded-full bg-clay-deep px-1.5 py-0.5 text-[10px] font-semibold text-white">{t.new}</span>}
        {discount > 0 && <span className="rounded-full bg-gold-deep px-1.5 py-0.5 text-[10px] font-semibold text-white">{fmt(t.off, { n: formatNumber(discount, locale) })}</span>}
      </div>}
      <div className="mt-auto bg-violet/5 p-2.5">
        {actionHref ? <ButtonLink href={actionHref} className="h-9! w-full! rounded-full! text-[12px]">{actionLabel}</ButtonLink> :
          <span aria-disabled="true" className="block w-full cursor-not-allowed rounded-full bg-line py-2 text-center text-[12px] font-medium text-ink-faint">{actionLabel}</span>}
      </div>
    </article>
  );
}
