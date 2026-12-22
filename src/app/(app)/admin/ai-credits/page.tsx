import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { appAdminAccess } from "../guard";
import { MiniPlansEditor } from "./MiniPlansEditor";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت پلن‌های مینی پلاس", robots: { index: false } };

export default async function AiCreditsPage() {
  const access = await appAdminAccess("/admin/ai-credits");
  if (access !== "ok") return <Notice tone="error">دسترسی ندارید.</Notice>;
  const { data: plans, error } = await supabaseAdmin()!.from("ai_credit_plans").select("id,name,price,duration_days,active,published,public_code,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota").in("public_code", ["mini-starter", "mini-plus", "mini-pro"]).order("sort_order");
  return <div dir="rtl" className="mx-auto max-w-3xl space-y-5 p-4"><AdminNav active="aicredits"/><header><h1 className="text-2xl font-bold">پلن‌های مینی پلاس</h1><p className="mt-2 text-sm leading-6 text-ink-soft">قیمت‌ها به تومان هستند. اینجا می‌توانی قیمت و سهمیهٔ هر قابلیت را ویرایش کنی. ذخیره‌کردن تغییرات، پلن‌ها را منتشر نمی‌کند؛ انتشار فقط با دکمهٔ پایین انجام می‌شود.</p></header>{error ? <Notice tone="error">ساختار انتشار هنوز در دیتابیس آماده نیست. مهاجرت نسخهٔ جدید باید اعمال شود.</Notice> : <MiniPlansEditor plans={plans ?? []}/>}</div>;
}
