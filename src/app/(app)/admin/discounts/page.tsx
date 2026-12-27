import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getAdminUser } from "@/lib/admin";
import { getCurrentUser } from "@/lib/supabase/server";
import { listDiscountsAdmin, listDiscountTargetsAdmin } from "@/lib/discounts/admin-actions";
import { DiscountsAdmin } from "./DiscountsAdmin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تخفیف‌ها و کوپن‌ها", robots: { index: false } };
export default async function DiscountsPage() {
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/discounts");
  if (!(await getAdminUser())) return <p className="p-6">دسترسی ادمین لازم است.</p>;
  const [discounts, targets] = await Promise.all([listDiscountsAdmin(), listDiscountTargetsAdmin()]);
  return <main className="mx-auto max-w-3xl"><AdminNav active="discounts" /><h1 className="mb-5 text-2xl font-bold">تخفیف‌ها و کوپن‌ها</h1><DiscountsAdmin discounts={discounts} targets={targets} /></main>;
}
