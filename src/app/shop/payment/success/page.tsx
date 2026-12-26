import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export default async function PaymentSuccessPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/account/receipts");
  if (ref) {
    const store = supabaseAdmin();
    const { data } = await store?.from("payment_orders").select("id").eq("user_id", user.id).eq("status", "paid").eq("ref_id", ref).order("paid_at", { ascending: false }).limit(1).maybeSingle() ?? { data: null };
    if (data?.id) redirect(`/account/receipts/${data.id}`);
  }
  redirect("/account/receipts");
}
