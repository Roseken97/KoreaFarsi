import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { getMyReceipt } from "@/lib/payments/receipts";
import { ReceiptCard } from "../ReceiptCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رسید پرداخت", robots: { index: false } };
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/account/receipts/${encodeURIComponent(id)}`);
  const [{ locale }, receipt] = await Promise.all([getMessages(), getMyReceipt(id)]);
  if (!receipt) notFound();
  return <ReceiptCard receipt={receipt} locale={locale} detailed />;
}
