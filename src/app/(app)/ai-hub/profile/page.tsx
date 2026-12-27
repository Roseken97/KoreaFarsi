/* eslint-disable @next/next/no-img-element -- approved local SVG/webp art and dynamic account avatars */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApprovedAiArt } from "@/components/ai-hub/ApprovedAiUi";
import type { CSSProperties } from "react";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { getProfile } from "@/lib/profile";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SubPageHeader } from "@/components/shell/SubPageHeader";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  return { title: locale === "en" ? "Assistant profile" : "پروفایل دستیار", robots: { index: false } };
}

type Capability = "public_chat" | "conversation" | "writing_53" | "writing_54";
type Subscription = {
  id: string;
  plan_name: string;
  source: string;
  starts_at: string;
  ends_at: string;
  used_tokens: number | null;
  public_chat_remaining: number | null;
  conversation_remaining: number | null;
  writing_53_remaining: number | null;
  writing_54_remaining: number | null;
};
const CAPABILITIES: { key: Capability; fa: string; en: string }[] = [
  { key: "public_chat", fa: "چت عمومی", en: "General chat" },
  { key: "conversation", fa: "مکالمهٔ متنی", en: "Text conversation" },
  { key: "writing_53", fa: "تصحیح سؤال ۵۳", en: "Question 53 reviews" },
  { key: "writing_54", fa: "تصحیح سؤال ۵۴", en: "Question 54 reviews" },
];
const REMAINING: Record<Capability, keyof Subscription> = {
  public_chat: "public_chat_remaining",
  conversation: "conversation_remaining",
  writing_53: "writing_53_remaining",
  writing_54: "writing_54_remaining",
};

export default async function AssistantProfilePage() {
  const [{ locale }, profile] = await Promise.all([getMessages(), getProfile()]);
  const en = locale === "en";
  if (isSupabaseConfigured && !profile) redirect("/auth/login?next=/ai-hub/profile");
  const store = profile ? supabaseAdmin() : null;
  const date = (value: string) => new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(value));

  if (!profile || !store) {
    return <main dir={en ? "ltr" : "rtl"} className="mx-auto max-w-2xl p-4">
      <SubPageHeader title={en ? "Assistant profile" : "پروفایل دستیار"} backHref="/ai-hub" backLabel={en ? "Assistant" : "دستیار"} />
      <Notice>{en ? "Sign in to view your assistant plan and usage." : "برای دیدن اشتراک و میزان استفاده، وارد حسابت شو."}</Notice>
    </main>;
  }

  const now = new Date().toISOString();
  const { data: subscriptions, error } = await store
    .from("ai_credit_subscriptions")
    .select("id,plan_name,source,starts_at,ends_at,used_tokens,public_chat_remaining,conversation_remaining,writing_53_remaining,writing_54_remaining")
    .eq("user_id", profile.user.id)
    .eq("status", "active")
    .lte("starts_at", now)
    .gt("ends_at", now)
    .order("ends_at", { ascending: true });
  const active = (subscriptions ?? []) as Subscription[];
  const ids = active.map((item) => item.id);
  const { data: reservations } = ids.length
    ? await store.from("ai_quota_reservations").select("subscription_id,capability,status").in("subscription_id", ids).in("status", ["reserved", "committed"])
    : { data: [] as { subscription_id: string; capability: string; status: string }[] };

  const consumed = new Map<string, Record<Capability, number>>();
  for (const item of reservations ?? []) {
    if (!CAPABILITIES.some((capability) => capability.key === item.capability)) continue;
    const key = item.subscription_id as string;
    const values = consumed.get(key) ?? { public_chat: 0, conversation: 0, writing_53: 0, writing_54: 0 };
    values[item.capability as Capability] += 1;
    consumed.set(key, values);
  }
  const profileName = profile.name || profile.user.email || (en ? "Your assistant account" : "حساب دستیار شما");

  const palette = [["#c27ca4","#f8e6f0"],["#a180c9","#eee4fa"],["#d69079","#fce9e2"],["#879bd2","#e7edf9"]];
  return <main className="mp-page" dir={en?"ltr":"rtl"}>
    <header className="mp-header mp-clean-header">
      <Link href="/ai-hub" className="mp-back" aria-label={en?"Back":"بازگشت"}><ApprovedAiArt name="profileBack"/></Link>
      <div className="mp-heading"><h1>{en?"Assistant profile":"پروفایل دستیار"}</h1><p>{en?"Membership and usage":"اشتراک و سهمیه‌ها"}</p></div>
      <span className="mp-mini-logo"><img src="/ai-hub/exact/profile-avatar.svg" alt="" /></span>
    </header>
    <div className="mp-identity mp-identity-clean"><span className="mp-account-icon"><ApprovedAiArt name="profileIdentity"/></span><div className="mp-id-copy"><h2>{profileName}</h2>{profile.user.email&&<p dir="ltr">{profile.user.email}</p>}</div><span className="mp-account-label">{en?"Account":"حساب کاربری"}</span></div>
    {error && <Notice tone="error">{en ? "Subscription information could not be loaded. Refresh the page and try again." : "اطلاعات اشتراک بارگذاری نشد. صفحه را تازه‌سازی کن."}</Notice>}
    {!error && active.length === 0 && <section className="mp-empty"><span className="mp-empty-icon"><ApprovedAiArt name="profileEmpty"/></span><h2>{en?"No active plan":"اشتراک فعالی نداری"}</h2><p>{en?"Choose a plan to view your limits and expiry here.":"با انتخاب یکی از پلن‌ها، سهمیه‌ها و مدت اعتبار اشتراکت اینجا نمایش داده می‌شن."}</p><Link className="mp-main-btn" href="/ai-hub/plans">{en?"View plans":"دیدن پلن‌ها"}</Link></section>}
    {active.map(subscription=>{
      const used=consumed.get(subscription.id)??{public_chat:0,conversation:0,writing_53:0,writing_54:0};
      const duration=Math.max(1,new Date(subscription.ends_at).getTime()-new Date(subscription.starts_at).getTime());
      const msLeft=Math.max(0,new Date(subscription.ends_at).getTime()-new Date(now).getTime());
      const daysLeft=Math.ceil(msLeft/86400000);
      const hasMiniQuotas=subscription.public_chat_remaining!==null;
      const name=subscription.plan_name.toLowerCase();
      const planKind=/plus|پلاس/.test(name)?"Plus":/pro|پرو/.test(name)?"Pro":/starter|استارتر|پایه/.test(name)?"Starter":null;
      return <div key={subscription.id}>
        <section className="mp-plan-card mp-plan-compact"><header>
          {planKind&&<div className="mp-plan-badge"><img src={`/ai-hub/exact/KoreaFarsi-Membership-${planKind}.svg`} alt={planKind}/></div>}
          <div className="mp-plan-title"><small>{en?"Current plan":"پلن فعلی"}</small><h2>{subscription.plan_name}</h2></div><span className="mp-active">{en?"Active":"فعال"}</span></header>
          <div className="mp-plan-facts"><div><small>{en?"Valid until":"اعتبار تا"}</small><strong>{date(subscription.ends_at)}</strong></div><div><small>{en?"Remaining":"باقی‌مانده"}</small><b dir="ltr">{daysLeft} <small>{en?"days":"روز"}</small></b></div></div>
          <div className="mp-days-track"><i style={{width:`${Math.min(100,msLeft/duration*100)}%`}}/></div>
        </section>
        {hasMiniQuotas ? <><h2 className="mp-subtitle">{en?"Remaining allowance":"سهمیهٔ باقی‌مانده"}</h2><div className="mp-quotas">{CAPABILITIES.map(({key,fa,en:english},index)=>{
          const remaining=Math.max(0,Number(subscription[REMAINING[key]]??0)),spent=used[key],total=spent+remaining,pct=total>0?Math.min(100,spent/total*100):0;
          return <article key={key} className="mp-quota" style={{"--mc":palette[index][0],"--mb":palette[index][1]} as CSSProperties}>
            <div className="mp-q-head"><span className="mp-q-icon"><ApprovedAiArt name={`quota${index}`}/></span><div className="mp-q-name"><b>{en?english:fa}</b></div></div>
            <div className="mp-q-value"><strong dir="ltr">{remaining}<small>/{total}</small></strong><small>{en?"Remaining":"باقی‌مانده"}</small></div>
            <div className="mp-track" role="progressbar" aria-label={en?english:fa} aria-valuenow={spent} aria-valuemax={total}><i style={{width:`${pct}%`}}/></div>
            <div className="mp-q-meta"><span>{en?"Used":"مصرف‌شده"}</span><b dir="ltr">{spent}</b></div>
          </article>})}</div></>:<Notice>{en?"This plan uses a token balance rather than per-feature quotas.":"این اشتراک بر اساس موجودی توکن است و سهمیهٔ جداگانه برای هر قابلیت ندارد."}</Notice>}
      </div>
    })}
    <div className="mp-menu"><Link className="mp-receipt" href="/ai-hub/plans"><ApprovedAiArt name="profileMenu0"/><b>{en?"Manage membership":"مدیریت اشتراک"}</b><span>‹</span></Link><Link href="/account/receipts" className="mp-receipt"><ApprovedAiArt name="profileMenu1"/><b>{en?"Assistant purchase receipts":"رسیدهای خرید دستیار"}</b><span>‹</span></Link></div>
    <Link href="/ai-hub/chat" className="mp-main-btn mp-return"><ApprovedAiArt name="profileReturn"/>{en?"Back to chat":"بازگشت به گفتگو"}</Link>
  </main>;
}
