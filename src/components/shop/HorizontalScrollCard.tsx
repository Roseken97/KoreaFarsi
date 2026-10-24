"use client";

import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { formatNumber, type Locale } from "@/lib/i18n/config";

interface HorizontalScrollCardProps {
  id: string;
  title: string;
  description?: string | null;
  image?: string | null;
  price: number;
  category?: "four-skills" | "specialized";
  isNew?: boolean;
  discount?: number;
  actionLabel: string;
  actionHref: string;
  locale: Locale;
}

const categoryLabels = {
  "four-skills": "چهارمهارت",
  specialized: "تخصصی",
};

export function HorizontalScrollCard({
  id,
  title,
  description,
  image,
  price,
  category,
  isNew,
  discount,
  actionLabel,
  actionHref,
  locale,
}: HorizontalScrollCardProps) {
  const discountedPrice = discount ? price * (1 - discount / 100) : price;

  return (
    <div className="relative w-64 shrink-0 rounded-2xl bg-surface shadow-soft overflow-hidden transition hover:shadow-lift">
      {/* Image */}
      {image ? (
        <div className="relative h-40 w-full overflow-hidden bg-cream-deep">
          <Image src={image} alt={title} fill className="object-cover" />
        </div>
      ) : (
        <div className="h-40 w-full bg-gradient-to-br from-blush-soft to-sage-soft" />
      )}

      {/* Tags */}
      {(isNew || discount) && (
        <div className="absolute top-3 start-3 flex gap-2">
          {isNew && (
            <span className="bg-clay-deep text-white text-xs font-semibold px-2 py-1 rounded-full">
              جدید
            </span>
          )}
          {discount && (
            <span className="bg-gold-deep text-white text-xs font-semibold px-2 py-1 rounded-full">
              {discount}% تخفیف
            </span>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Category */}
        {category && (
          <span className="inline-block text-xs font-semibold text-ink-faint bg-cream-deep px-2.5 py-1 rounded-full">
            {categoryLabels[category]}
          </span>
        )}

        {/* Title */}
        <h3 className="font-semibold text-sm leading-tight text-ink line-clamp-2" dir="auto">
          {title}
        </h3>

        {/* Description */}
        {description && (
          <p className="text-xs text-ink-soft line-clamp-2" dir="auto">
            {description}
          </p>
        )}

        {/* Price */}
        <div className="space-y-1">
          {discount ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-ink">{formatNumber(Math.round(discountedPrice), locale)} تومان</span>
              <span className="text-xs text-ink-soft line-through">{formatNumber(price, locale)}</span>
            </div>
          ) : (
            <span className="text-sm font-bold text-ink">{formatNumber(price, locale)} تومان</span>
          )}
        </div>

        {/* Action Button */}
        <ButtonLink href={actionHref} className="w-full! py-2 text-sm">
          {actionLabel}
        </ButtonLink>
      </div>
    </div>
  );
}
