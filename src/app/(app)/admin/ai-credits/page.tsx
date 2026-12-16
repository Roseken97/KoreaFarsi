import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { appAdminAccess } from "../guard";
import { PlanForm } from "./PlanForm";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "AI credits", robots: { index: false } };
export default async function AiCreditsPage() {
  const access = await appAdminAccess("/admin/ai-credits");
  if (access !== "ok") return <Notice tone="error">دسترسی ندارید.</Notice>;
  const { data: plans } = await supabaseAdmin()!.from("ai_credit_plans").select("id,name,name_en,price,tokens,duration_days,active").order("sort_order").order("created_at");
  return <div dir="rtl" className="max-w-3xl space-y-5 p-4"><AdminNav active="aicredits"/><div><h1 className="text-2xl font-bold">پلن‌های اعتبار چت‌بات</h1><p className="mt-1 text-sm leading-6 text-ink-soft">سه پلن یا هر تعداد پلنی که لازم داری بساز؛ قیمت، تعداد توکن و مدت اعتبار از همین‌جا قابل تنظیم است. سه سؤال اول هر کاربر رایگان است.</p></div><PlanForm/><section className="rounded-card bg-surface p-5 shadow-soft"><h2 className="font-semibold">پلن‌های فعلی</h2><div className="mt-3 space-y-2">{(plans ?? []).map((p) => <div key={p.id} className="rounded-field border border-line p-3"><div className="mb-2 flex flex-wrap justify-between gap-2 text-sm"><span className="font-semibold">{p.name}</span><span>{Number(p.tokens).toLocaleString()} توکن · {Number(p.price).toLocaleString()} تومان · {p.duration_days} روز · {p.active ? "فعال" : "خاموش"}</span></div><PlanForm plan={p as { id: string; name: string; name_en: string | null; price: number; tokens: number; duration_days: number; active: boolean }} /></div>)}{!plans?.length && <p className="text-sm text-ink-soft">هنوز پلنی نساختی.</p>}</div></section></div>;
}
