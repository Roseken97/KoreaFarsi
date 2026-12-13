import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "پیوندهای کوریافارسی",
  description: "نشانی‌های رسمی کوریافارسی برای خوانندگان کتاب آموزش الفبای کره‌ای.",
  alternates: { canonical: "https://koreafarsi.ir/links" },
};

// Update this list when links change. Keep the /links route: it is printed in the alphabet book.
const links = [
  { label: "وب‌سایت کوریافارسی", info: "آشنایی با مسیر یادگیری و دوره‌ها", href: "/" },
  { label: "اپلیکیشن کوریافارسی", info: "ورود به محیط یادگیری", href: "/app" },
  { label: "کانال تلگرام کوریافارسی", info: "آموزش‌ها و خبرهای کوریافارسی", href: "https://t.me/KoreaFarsi" },
  { label: "کتاب‌های کوریافارسی", info: "معرفی کتاب‌ها", href: "/shop/books" },
  { label: "ارتباط با پشتیبانی", info: "راه‌های تماس و پشتیبانی", href: "/contact" },
];

export default function KoreaFarsiLinksPage() {
  return (
    <main dir="rtl" lang="fa" className="min-h-[100svh] bg-[#f7f4fb] px-5 py-10 text-[#251c31] sm:py-16">
      <div className="mx-auto max-w-md">
        <header className="mb-8">
          <p dir="ltr" className="mb-5 text-right text-xs font-semibold tracking-[0.20em] text-[#664792]">KOREAFARSI</p>
          <h1 className="mb-3 text-3xl font-extrabold sm:text-4xl">پیوندهای کوریافارسی</h1>
          <p className="text-base leading-8 text-[#554961]">از اینجا به سایت، اپ و کانال کوریافارسی دسترسی داری.</p>
        </header>
        <nav aria-label="پیوندهای کوریافارسی">
          <ul className="space-y-3">
            {links.map(({ label, info, href }) => (
              <li key={href}>
                <a href={href} className="flex min-h-20 items-center justify-between gap-4 rounded-2xl border border-[#ded3eb] bg-white px-5 py-3 transition-colors hover:bg-[#f1eafa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#674593]">
                  <span>
                    <span className="block font-bold">{label}</span>
                    <span className="mt-1 block text-sm text-[#63556c]">{info}</span>
                  </span>
                  <span aria-hidden="true" className="text-lg text-[#674593]">←</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-8 border-t border-[#ded3eb] pt-4 text-sm text-[#63556c]">همراهِ کتاب آموزش الفبای کره‌ای</p>
      </div>
    </main>
  );
}
