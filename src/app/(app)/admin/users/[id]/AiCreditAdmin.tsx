import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatDate } from "../StatusBadge";
export async function AiCreditAdmin({ userId }: { userId: string }) {
  const store = supabaseAdmin();
  if (!store) return null;
  const [{ data: subs }, { data: ledger }] = await Promise.all([
    store.from("ai_credit_subscriptions").select("id,plan_name,granted_tokens,used_tokens,starts_at,ends_at,status").eq("user_id", userId).order("ends_at", { ascending: false }).limit(10),
    store.from("ai_credit_ledger").select("created_at,service,source,input_tokens,output_tokens,total_tokens,ok").eq("user_id", userId).order("created_at", { ascending: false }).limit(10),
  ]);
  const granted = (subs ?? []).reduce((n, s) => n + Number(s.granted_tokens), 0);
  const used = (subs ?? []).reduce((n, s) => n + Number(s.used_tokens), 0);
  return <section className="mt-4 rounded-card bg-surface p-5 shadow-soft"><h2 className="font-display text-lg font-semibold">اعتبار چت‌بات و ترجمه</h2><div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm"><div><b className="block text-lg">{granted.toLocaleString()}</b><span className="text-ink-soft">کل توکن</span></div><div><b className="block text-lg">{used.toLocaleString()}</b><span className="text-ink-soft">مصرف‌شده</span></div><div><b className="block text-lg">{Math.max(0, granted-used).toLocaleString()}</b><span className="text-ink-soft">باقی‌مانده</span></div></div><div className="mt-4 space-y-2 text-[12px]">{(subs ?? []).map((s) => <div key={s.id} className="rounded-field border border-line p-2"><b>{s.plan_name}</b> · {Number(s.granted_tokens).toLocaleString()} توکن · مصرف {Number(s.used_tokens).toLocaleString()} · {s.status === "active" ? "فعال" : "منقضی/غیرفعال"}<br/><span className="text-ink-soft">شروع: {formatDate(s.starts_at, "fa")} · پایان: {formatDate(s.ends_at, "fa")}</span></div>)}{!subs?.length && <p className="text-ink-soft">هنوز اشتراکی ثبت نشده.</p>}</div><details className="mt-4"><summary className="cursor-pointer font-semibold">گزارش درخواست‌های اخیر</summary><div className="mt-2 space-y-1 text-[12px]">{(ledger ?? []).map((x, i) => <div key={i} className="flex justify-between gap-2 border-b border-line py-1"><span>{x.service === "translator" ? "ترجمه" : "چت‌بات"} · {x.source}</span><b dir="ltr">{Number(x.total_tokens).toLocaleString()} tokens</b></div>)}</div></details></section>;
}
