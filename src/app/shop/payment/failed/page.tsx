import Link from "next/link";
export const metadata = { title: "پرداخت کامل نشد", robots: { index: false } };
export default function PaymentFailedPage() {
  return <main dir="rtl" className="mx-auto max-w-lg space-y-4 px-4 py-12">
    <h1 className="text-xl font-bold">پرداخت کامل نشد</h1>
    <p className="text-sm leading-7 text-ink-soft">اگر مبلغی از حسابت کم شده، ابتدا رسیدهای خرید را بررسی کن. اگر رسید ثبت نشده، با پشتیبانی تماس بگیر و کد پیگیری بانک را ارائه بده.</p>
    <div className="flex flex-wrap gap-3">
      <Link href="/account/receipts" className="rounded-full bg-violet px-4 py-2 text-sm font-semibold text-white">رسیدهای خرید</Link>
      <Link href="/account/help" className="rounded-full border border-line px-4 py-2 text-sm font-semibold">پشتیبانی</Link>
    </div>
  </main>;
}
