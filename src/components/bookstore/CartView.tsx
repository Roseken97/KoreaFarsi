"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { MinusIcon, PlusIcon, ShoppingBagIcon, TrashIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import { ZarinpalButton } from "@/components/bookstore/ZarinpalButton";
import { canCheckoutDigitalLine } from "@/lib/bookstore/online-checkout";
import { useCart } from "@/lib/bookstore/cart";
import { formatPrice } from "@/lib/bookstore/format";
import { isPurchasable, priceFor, titles, type Product } from "@/lib/bookstore/types";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { BookstoreHeader } from "./BookstoreHeader";
import { ProductCover } from "./ProductCover";

export function CartView({ products }: { products: Product[]; contactFallback: ReactNode }) {
  const { m, locale } = useI18n();
  const t = m.bookstore;
  const { lines, hydrated, setQuantity, remove } = useCart();

  // Drop lines whose product disappeared or is no longer purchasable.
  const rows = lines
    .map((line) => ({ line, product: products.find((p) => p.slug === line.slug) }))
    .filter((r): r is { line: typeof r.line; product: Product } => Boolean(r.product && isPurchasable(r.product)));
  const total = rows.reduce((sum, { line, product }) => sum + priceFor(product, line.format) * line.quantity, 0);

  const payable = rows.length === 1 && canCheckoutDigitalLine(rows[0].product, rows[0].line);

  return (
    <div className="animate-fade-up">
      <BookstoreHeader backHref="/bookstore" />
      <h1 className="font-display text-3xl font-semibold">{t.cart.title}</h1>

      {!hydrated ? null : rows.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-3xl bg-blush-soft text-blush">
            <ShoppingBagIcon width={30} height={30} />
          </span>
          <p className="mt-4 text-ink-soft">{t.cart.empty}</p>
          <ButtonLink href="/bookstore" variant="secondary" className="mt-6 w-auto! px-8">
            {t.cart.browse}
          </ButtonLink>
        </div>
      ) : (
        <div className="mt-6 grid gap-6">
          <ul className="divide-y divide-line/70 overflow-hidden rounded-card bg-surface shadow-soft">
            <AnimatePresence initial={false}>
              {rows.map(({ line, product }) => {
              const unit = priceFor(product, line.format);
              return (
                <motion.li
                  key={`${line.slug}-${line.format}`}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex gap-3 overflow-hidden p-4"
                >
                  <Link href={`/bookstore/${product.slug}`} className="w-14 shrink-0">
                    <ProductCover product={product} sizes="56px" mini />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/bookstore/${product.slug}`} className="line-clamp-2 text-sm font-semibold text-ink">
                      {titles(product, locale).primary}
                    </Link>
                    <span className="mt-0.5 text-xs text-ink-soft">{t.formatsLong[line.format]}</span>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center gap-1 rounded-full border border-line p-0.5">
                        <button
                          onClick={() => setQuantity(line.slug, line.format, line.quantity - 1)}
                          aria-label={t.cart.decrease}
                          className="grid size-7 place-items-center rounded-full text-ink-soft hover:bg-cream"
                        >
                          <MinusIcon width={14} height={14} />
                        </button>
                        <span className="min-w-6 text-center text-sm font-medium" aria-live="polite">
                          {formatNumber(line.quantity, locale)}
                        </span>
                        <button
                          onClick={() => setQuantity(line.slug, line.format, line.quantity + 1)}
                          aria-label={t.cart.increase}
                          className="grid size-7 place-items-center rounded-full text-ink-soft hover:bg-cream"
                        >
                          <PlusIcon width={14} height={14} />
                        </button>
                      </div>
                      <span className="text-sm font-semibold">{formatPrice(unit * line.quantity, locale, m)}</span>
                    </div>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => remove(line.slug, line.format)}
                    aria-label={t.cart.remove}
                    className="grid size-8 shrink-0 place-items-center self-start rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
                  >
                    <TrashIcon width={16} height={16} />
                  </motion.button>
                </motion.li>
              );
              })}
            </AnimatePresence>
          </ul>

          <aside className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-ink-soft">{t.cart.total}</span>
              <span className="font-display text-xl font-semibold">{formatPrice(total, locale, m)}</span>
            </div>
            <p className="rounded-field bg-cream px-4 py-3 text-[13px] leading-6 text-ink-soft">{t.cart.note}</p>
            {payable ? <ZarinpalButton productId={rows[0].product.id} label={locale === "fa" ? "پرداخت آنلاین" : "Pay online"} /> : (
          <p role="status" className="text-sm leading-6">{locale === "fa" ? "در حال حاضر خرید آنلاین برای یک محصول دیجیتال در هر سفارش انجام می‌شود. سایر موارد را جداگانه تهیه کن؛ فروش نسخهٔ چاپی پس از آماده‌شدن ارسال فعال می‌شود." : "Online checkout currently supports one digital product per order. Order other items separately; printed books will become available when shipping is ready."}</p>
        )}
          </aside>
        </div>
      )}
    </div>
  );
}
