"use client";

import Link from "next/link";
import { legalCopy, legalLinks } from "@/lib/legal-copy";
import { useState, type ReactNode } from "react";
import { StatusScreen } from "@/components/auth/StatusScreen";
import { RequestForm } from "@/components/bookstore/CartView";
import { ProductCover } from "@/components/bookstore/ProductCover";
import { CheckCircleIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import { formatPrice, levelLabel } from "@/lib/bookstore/format";
import { compareAtFor, discountPercent, priceFor, titles, type Product } from "@/lib/bookstore/types";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

export function CheckoutView({ product, defaultName, contactFallback, successHref = "/courses" }: { product: Product; defaultName: string; contactFallback: ReactNode; successHref?: string }) {
  const { m, locale } = useI18n();
  const t = m.bookstore;
  const [done, setDone] = useState(false);

  // Courses have no formats; their one line is stored under the default "pdf" format.
  const format = product.format[0] ?? "pdf";
  const price = priceFor(product, format);
  const compareAt = compareAtFor(product, format);
  const discount = discountPercent(product, format);
  const { primary, secondary } = titles(product, locale);
  const level = levelLabel(product.level, m);

  if (done) {
    return (
      <div className="animate-fade-up mx-auto flex min-h-[60dvh] max-w-md flex-col">
        <StatusScreen
          icon={<CheckCircleIcon width={32} height={32} />}
          title={t.request.successTitle}
          action={<ButtonLink href={successHref}>{t.checkout.successCta}</ButtonLink>}
        >
          <p>{t.request.successBody}</p>
        </StatusScreen>
      </div>
    );
  }

  return (
    <div className="mt-2 grid gap-6">
      <section aria-label={t.checkout.summary} className="flex gap-4 rounded-card bg-surface p-4 shadow-soft">
        <div className="w-24 shrink-0">
          <ProductCover product={product} sizes="96px" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {level && <span className="text-xs font-medium text-blush">{level}</span>}
          <h2 className="line-clamp-2 text-base leading-snug font-semibold text-ink" dir="auto">
            {primary}
          </h2>
          {secondary && (
            <p className="truncate text-xs text-ink-faint">
              <bdi>{secondary}</bdi>
            </p>
          )}
          <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
            <span className="text-lg font-bold text-ink">{formatPrice(price, locale, m)}</span>
            {compareAt && <span className="text-xs text-ink-faint line-through">{formatNumber(compareAt, locale)}</span>}
            {discount > 0 && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-deep">{fmt(t.off, { n: formatNumber(discount, locale) })}</span>}
          </div>
        </div>
      </section>

      <section className="rounded-card bg-surface p-5 shadow-soft">
        <h2 className="text-sm font-semibold text-ink">{t.checkout.stepsTitle}</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {t.checkout.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3 text-[13px] leading-6 text-ink-soft">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet-soft text-xs font-semibold text-violet-deep">{formatNumber(i + 1, locale)}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-field bg-cream px-4 py-3 text-[13px] leading-6 text-ink-soft">{t.checkout.payNote}</p>
      </section>

      <section className="rounded-card bg-surface p-5 shadow-soft [&_form]:border-t-0 [&_form]:pt-0">
        <nav aria-label={m.homepage.menu.terms} className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-soft">
          {legalLinks.map(({ kind, href }) => <Link key={kind} href={href} target="_blank" rel="noopener" className="underline underline-offset-2">{legalCopy(locale)[kind].title}</Link>)}
        </nav>
        <RequestForm lines={[{ slug: product.slug, format, quantity: 1 }]} defaultName={defaultName} emptyMessage={t.checkout.unavailable} contactFallback={contactFallback} onDone={() => setDone(true)} />
      </section>
    </div>
  );
}
