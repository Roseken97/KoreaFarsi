import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { getMyReceipt } from "@/lib/payments/receipts";
import { PrintReceipt } from "../PrintReceipt";
import { ReceiptCard } from "../ReceiptCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رسید پرداخت", robots: { index: false } };
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/account/receipts/${encodeURIComponent(id)}`);
  const [{ locale }, receipt] = await Promise.all([getMessages(), getMyReceipt(id)]);
  if (!receipt) notFound();
  const en = locale === "en";
  return <main className="animate-fade-up mx-auto max-w-2xl space-y-4">
    <SubPageHeader title={en ? "Payment receipt" : "رسید پرداخت"} backHref="/account/receipts" backLabel={en ? "Purchase receipts" : "رسیدهای خرید"} />
    <ReceiptCard receipt={receipt} locale={locale} detailed />
    <div className="mx-auto grid max-w-[400px] gap-2 print:hidden">
      <Link href={receipt.category === "assistant" ? "/ai-hub" : receipt.category === "course" ? "/courses" : "/library"} className="rounded-full bg-violet px-4 py-2.5 text-center text-sm font-semibold text-white">{en ? "Continue" : receipt.category === "assistant" ? "ورود به دستیار" : receipt.category === "course" ? "رفتن به دوره‌های من" : "رفتن به کتابخانه"}</Link>
      <PrintReceipt label={en?"Save / print receipt":"ذخیره رسید PDF"}/>
    </div>
    <Link href="/account/receipts" className="inline-flex print:hidden rounded-full border border-violet/35 px-4 py-2 text-sm font-semibold text-violet">{en ? "All receipts" : "همهٔ رسیدها"}</Link>
  </main>;
}
