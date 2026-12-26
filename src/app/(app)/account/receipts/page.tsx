import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { getMyReceipts } from "@/lib/payments/receipts";
import { ReceiptCard } from "./ReceiptCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رسیدهای خرید", robots: { index: false } };

export default async function ReceiptsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/account/receipts");
  const [{ locale }, receipts] = await Promise.all([getMessages(), getMyReceipts()]);
  const en = locale === "en";
  return <main className="animate-fade-up mx-auto max-w-2xl space-y-4">
    <SubPageHeader title={en ? "Purchase receipts" : "رسیدهای خرید"} backHref="/account" backLabel={en ? "My account" : "حساب من"} />
    {receipts.length ? receipts.map((receipt) => <ReceiptCard key={receipt.id} receipt={receipt} locale={locale} />) : <Notice>{en ? "No paid purchases yet." : "هنوز خرید پرداخت‌شده‌ای در حساب شما ثبت نشده است."}</Notice>}
  </main>;
}
