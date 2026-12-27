"use client";

import Link from "next/link";
import { MinusIcon, PlusIcon, ShoppingBagIcon, TrashIcon } from "@/components/icons";
import { ZarinpalButton } from "@/components/bookstore/ZarinpalButton";
import { canCheckoutDigitalLine } from "@/lib/bookstore/online-checkout";
import { useCart } from "@/lib/bookstore/cart";
import { formatPrice } from "@/lib/bookstore/format";
import { isPurchasable, priceFor, titles, type Product } from "@/lib/bookstore/types";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { ProductCover } from "@/components/bookstore/ProductCover";

const primaryBtn = "flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-white/90 px-7 font-extrabold text-[#1C1336] transition hover:bg-white disabled:opacity-60";

/** Website cart: the same cart as the app (stored in this browser), single digital item checkout via the online gateway. */
export function ShopCart({ products }: { products: Product[]; telegram: string | null }) {
  const { m, locale } = useI18n();
  const t = m.bookstore;
  const { lines, hydrated, setQuantity, remove } = useCart();

  const rows = lines
    .map((line) => ({ line, product: products.find((p) => p.slug === line.slug) }))
    .filter((r): r is { line: typeof r.line; product: Product } => Boolean(r.product && isPurchasable(r.product)));
  const total = rows.reduce((sum, { line, product }) => sum + priceFor(product, line.format) * line.quantity, 0);

  const payable = rows.length === 1 && canCheckoutDigitalLine(rows[0].product, rows[0].line);

  if (!hydrated) return null;

  if (rows.length === 0) {
    return (
      <div className="mt-10 flex flex-col items-center gap-4 text-center">
        <span className="grid size-16 place-items-center rounded-3xl bg-[#FF8FC7]/15 text-[#FF8FC7]">
          <ShoppingBagIcon width={30} height={30} />
        </span>
        <p className="m-0 text-[#C9BEE3]">{t.cart.empty}</p>
        <Link href="/shop" className={primaryBtn}>
          {m.shop.continueShopping}
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {rows.map(({ line, product }) => (
          <li key={`${line.slug}-${line.format}`} className="flex gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
            <Link href={`/shop/${product.slug}`} className="w-16 shrink-0">
              <ProductCover product={product} sizes="64px" mini />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <Link href={`/shop/${product.slug}`} className="line-clamp-2 text-[15px] font-extrabold text-white">
                {titles(product, locale).primary}
              </Link>
              <span className="text-xs text-[#A99FC4]">{t.formatsLong[line.format]}</span>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-1 rounded-full border border-white/15 p-0.5">
                  <button onClick={() => setQuantity(line.slug, line.format, line.quantity - 1)} aria-label={t.cart.decrease} className="grid size-7 place-items-center rounded-full text-[#C9BEE3] hover:bg-white/10">
                    <MinusIcon width={14} height={14} />
                  </button>
                  <span className="min-w-6 text-center text-sm font-bold text-white" aria-live="polite">
                    {formatNumber(line.quantity, locale)}
                  </span>
                  <button onClick={() => setQuantity(line.slug, line.format, line.quantity + 1)} aria-label={t.cart.increase} className="grid size-7 place-items-center rounded-full text-[#C9BEE3] hover:bg-white/10">
                    <PlusIcon width={14} height={14} />
                  </button>
                </div>
                <span className="text-sm font-extrabold text-[#6FF3EE]">{formatPrice(priceFor(product, line.format) * line.quantity, locale, m)}</span>
              </div>
            </div>
            <button onClick={() => remove(line.slug, line.format)} aria-label={t.cart.remove} className="grid size-8 shrink-0 place-items-center self-start rounded-full text-[#A99FC4] hover:bg-[#FF8FC7]/15 hover:text-[#FF8FC7]">
              <TrashIcon width={16} height={16} />
            </button>
          </li>
        ))}
      </ul>

      <aside className="flex flex-col gap-4 rounded-[28px] border border-white/10 bg-white/[0.05] p-5 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <span className="text-[#C9BEE3]">{t.cart.total}</span>
          <span className="text-xl font-black text-white">{formatPrice(total, locale, m)}</span>
        </div>
        <p className="m-0 rounded-2xl bg-white/[0.05] px-4 py-3 text-[13px] leading-6 text-[#C9BEE3]">{t.cart.note}</p>
        {payable ? <ZarinpalButton productId={rows[0].product.id} label={locale === "fa" ? "پرداخت آنلاین" : "Pay online"} /> : (
          <p role="status" className="text-sm leading-6">{locale === "fa" ? "در حال حاضر خرید آنلاین برای یک محصول دیجیتال در هر سفارش انجام می‌شود. سایر موارد را جداگانه تهیه کن؛ فروش نسخهٔ چاپی پس از آماده‌شدن ارسال فعال می‌شود." : "Online checkout currently supports one digital product per order. Order other items separately; printed books will become available when shipping is ready."}</p>
        )}
        <Link href="/terms" className="text-center text-xs text-[#A99FC4] hover:text-white">
          {m.homepage.menu.terms}
        </Link>
      </aside>
    </div>
  );
}
