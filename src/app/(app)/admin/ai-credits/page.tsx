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
  const { data: plans } = await supabaseAdmin()!.from("ai_credit_plans").select("id,name,price,tokens,duration_days,active").order("sort_order").order("created_at");
  return <div dir="rtl" className="max-w-3xl space-y-5 p-4"><AdminNav active="aicredits"/><div><h1 className="text-2xl font-bold">پلن‌های اعتبار چت‌بات</h1><p className="mt-1 text-sm leading-6 text-ink-soft">سه سؤال اول هر کاربر در هر ماه رایگان است. به‌طور تقریبی هر سؤال تخصصی حدود ۱۰ هزار توکن مصرف می‌کند؛ سؤال‌های کوتاه یا طولانی می‌توانند کمتر یا بیشتر مصرف کنند.</p></div><PlanForm/><section className="rounded-card bg-surface p-5 shadow-soft"><h2 className="font-semibold">پلن‌های فعلی</h2><div className="mt-3 space-y-2">{(plans ?? []).map((p) => <div key={p.id} className="flex flex-wrap justify-between gap-2 rounded-field border border-line p-3 text-sm"><span className="font-semibold">{p.name}</span><span>{Number(p.tokens).toLocaleString()} توکن · حدود {Math.floor(Number(p.tokens) / 10000).toLocaleString()} سؤال تخصصی · {Number(p.price).toLocaleString()} ریال · {p.duration_days} روز · {p.active ? "فعال" : "خاموش"}</span></div>)}{!plans?.length && <p className="text-sm text-ink-soft">هنوز پلنی نساختی.</p>}</div></section></div>;
}
