import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { getMyReceipts } from "@/lib/payments/receipts";
import { DetailEmpty } from "../AccountDetailDesign";
import { ReceiptCard } from "./ReceiptCard";
import "../account-detail.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رسیدهای خرید", robots: { index: false } };

export default async function ReceiptsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/account/receipts");
  const [{ locale }, receipts] = await Promise.all([getMessages(), getMyReceipts()]);
  const en = locale === "en";
  return <main className="animate-fade-up kad-page">
    <SubPageHeader title={en ? "Purchase receipts" : "رسیدهای خرید"} backHref="/account" backLabel={en ? "My account" : "حساب من"} />
    {receipts.length ? <ul className="kad-receipt-list">
      {receipts.map(receipt => <li key={receipt.id}><ReceiptCard receipt={receipt} locale={locale}/></li>)}
    </ul> : <DetailEmpty art="receipts" text={en ? "No paid purchases yet." : "هنوز رسید خریدی در حساب تو ثبت نشده."}/>}
  </main>;
}
