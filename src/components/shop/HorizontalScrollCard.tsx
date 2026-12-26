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
  appStyle?: boolean;
  actionText?: string;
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
  appStyle = false,
  actionText,
}: HorizontalScrollCardProps) {
  const { m } = useI18n();
  const t = m.bookstore.shop;
  const hasPrice = typeof price === "number";
  const discount = hasPrice && compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  const categoryLabel = category === "specialized" ? t.categories.specialized : category === "four-skills" ? t.categories.fourSkills : null;

  if (appStyle) {
    const fa = locale !== "en";
    const color = category === "four-skills" ? "#e5eafa" : category === "specialized" ? "#f0e5f9" : "#fce9ee";
    return <article className={`relative grid min-h-[178px] w-[275px] shrink-0 grid-cols-[minmax(0,1fr)_103px] overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_7px_18px_#34305213] min-[390px]:w-[308px] ${hidden ? "outline-2 outline-dashed outline-ink/40" : ""}`} dir="rtl">
      <div className="flex min-w-0 flex-col gap-1.5 p-3" dir={fa ? "rtl" : "ltr"}>
        {categoryLabel && <p className="text-[10px] font-semibold text-violet-deep">{categoryLabel}</p>}
        <h3 className="line-clamp-2 text-[13px] leading-5 font-bold" dir="auto">{title}</h3>
        {description && <p className="line-clamp-2 text-[11px] leading-4 text-ink-soft" dir="auto">{description}</p>}
        <div className="mt-auto">
          {hasPrice && <div className="flex flex-wrap justify-end gap-x-1.5 text-end"><b className="text-[13px]">{formatPrice(price,locale,m)}</b>{discount>0 && <span className="text-[10px] text-ink-soft line-through">{formatAmount(compareAt!,locale)}</span>}</div>}
          {actionHref ? <ButtonLink href={actionHref} className="mt-1 h-8! w-full! rounded-full! px-2! text-[11px]!">{actionText ?? actionLabel}</ButtonLink> : <span aria-disabled="true" className="mt-1 block rounded-full bg-line px-2 py-1.5 text-center text-xs text-ink-faint">{actionLabel}</span>}
        </div>
      </div>
      <div className="relative overflow-hidden rounded-s-[26%] rounded-e-[23px]" style={{background:color}}>
        {image || video ? <CoverMedia image={image} video={video} sizes="110px" className="object-cover"/> : <div className="grid h-full place-items-center px-2 text-center font-display text-3xl font-black text-violet/45" lang="ko">{category ? "한글" : "책"}</div>}
        <div className="absolute inset-x-1 top-2 flex flex-wrap gap-1">
          {hidden && <span className="rounded-full bg-white px-1.5 py-0.5 text-[9px] text-ink">{t.hidden}</span>}
          {isNew && <span className="rounded-full bg-white px-1.5 py-0.5 text-[9px] text-clay-deep">{t.new}</span>}
          {discount>0 && <span className="rounded-full bg-gold-soft px-1.5 py-0.5 text-[9px] font-bold text-gold-deep">{fmt(t.off,{n:formatNumber(discount,locale)})}</span>}
        </div>
      </div>
    </article>
  }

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
