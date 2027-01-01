import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { appAdminAccess } from "../guard";
import { MiniPlansEditor } from "./MiniPlansEditor";
import { ManualPlanRequests } from "./ManualPlanRequests";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت پلن‌های مینی پلاس", robots: { index: false } };

export default async function AiCreditsPage() {
  const access = await appAdminAccess("/admin/ai-credits");
  if (access !== "ok") return <Notice tone="error">دسترسی ندارید.</Notice>;
  const store = supabaseAdmin()!;
  const [{ data: plans, error }, { data: requests }] = await Promise.all([
    store.from("ai_credit_plans").select("id,name,price,duration_days,active,published,public_code,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota").in("public_code", ["mini-starter", "mini-plus", "mini-pro"]).order("sort_order"),
    store.from("ai_manual_mini_plan_requests").select("id,user_id,plan_name,price_toman,created_at,status").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
  ]);
  return <div dir="rtl" className="mx-auto max-w-3xl space-y-5 p-4"><AdminNav active="aicredits"/><header><h1 className="text-2xl font-bold">پلن‌های مینی پلاس</h1><p className="mt-2 text-sm leading-6 text-ink-soft">قیمت‌ها در پنل به ریال وارد می‌شوند و معادل تومان کنار ورودی دیده می‌شود. اینجا می‌توانی قیمت و سهمیهٔ هر قابلیت را ویرایش کنی. برای هر پلن جداگانه می‌توانی انتشار برای فروش را فعال کنی یا با «عدم انتشار» فروشش را متوقف کنی. ویرایش قیمت و سهمیه وضعیت انتشار را تغییر نمی‌دهد.</p></header>{error ? <Notice tone="error">ساختار پلن‌ها هنوز در دیتابیس آماده نیست.</Notice> : <><MiniPlansEditor plans={plans ?? []}/><ManualPlanRequests requests={requests ?? []}/></>}</div>;
}
