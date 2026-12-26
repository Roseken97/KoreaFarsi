import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowForwardIcon, SparkleIcon } from "@/components/icons";
import { Notice } from "@/components/ui/Notice";
import { formatNumber } from "@/lib/i18n/config";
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
  { key: "public_chat", fa: "پرسش از چت عمومی", en: "General chat questions" },
  { key: "conversation", fa: "پیام مکالمهٔ متنی", en: "Text conversation messages" },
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
  const number = (value: number) => formatNumber(value, locale);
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
  const [{ data: reservations }, { data: ledger }] = ids.length
    ? await Promise.all([
        store.from("ai_quota_reservations").select("subscription_id,capability,status").in("subscription_id", ids).in("status", ["reserved", "committed"]),
        store.from("ai_credit_ledger").select("subscription_id,total_tokens").in("subscription_id", ids).eq("source", "subscription"),
      ])
    : [{ data: [] as { subscription_id: string; capability: string; status: string }[] }, { data: [] as { subscription_id: string; total_tokens: number | string | null }[] }];

  const consumed = new Map<string, Record<Capability, number>>();
  for (const item of reservations ?? []) {
    if (!CAPABILITIES.some((capability) => capability.key === item.capability)) continue;
    const key = item.subscription_id as string;
    const values = consumed.get(key) ?? { public_chat: 0, conversation: 0, writing_53: 0, writing_54: 0 };
    values[item.capability as Capability] += 1;
    consumed.set(key, values);
  }
  const tokenTotals = new Map<string, number>();
  for (const row of ledger ?? []) {
    const key = row.subscription_id as string;
    tokenTotals.set(key, (tokenTotals.get(key) ?? 0) + Number(row.total_tokens ?? 0));
  }
  const profileName = profile.name || profile.user.email || (en ? "Your assistant account" : "حساب دستیار شما");

  return <main dir={en ? "ltr" : "rtl"} className="animate-fade-up mx-auto min-h-dvh max-w-2xl space-y-3 px-4 py-4">
    <SubPageHeader title={en ? "Assistant profile" : "پروفایل دستیار"} backHref="/ai-hub" backLabel={en ? "Assistant" : "دستیار"} />
    <section className="overflow-hidden rounded-[26px] border border-line bg-white p-3 text-ink shadow-[0_8px_20px_#5c4d9010]">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-indigo-soft"><Image src="/ui-refresh/KF-Mini-Soft-Avatar.svg" width={42} height={42} alt="" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink-soft">{en ? "KoreaFarsi personal assistant" : "دستیار اختصاصی کوریافارسی"}</p>
          <h2 className="mt-1 truncate text-lg font-bold">{profileName}</h2>
          {profile.user.email && <p className="mt-1 truncate text-xs text-ink-soft" dir="ltr">{profile.user.email}</p>}
        </div>
        <SparkleIcon width={20} height={20} className="shrink-0 text-[#ffd88a]" />
      </div>
    </section>

    {error && <Notice tone="error">{en ? "Subscription information could not be loaded. Refresh the page and try again." : "اطلاعات اشتراک بارگذاری نشد. صفحه را تازه‌سازی کن."}</Notice>}

    {!error && active.length === 0 && <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft">
      <h2 className="text-lg font-bold">{en ? "No active plan" : "اشتراک فعالی نداری"}</h2>
      <p className="mt-2 text-sm leading-7 text-ink-soft">{en ? "Choose a plan to see your assistant limits and validity here." : "یک پلن انتخاب کن تا سهمیه‌ها و مدت اعتبارش را اینجا ببینی."}</p>
      <Link href="/ai-hub/plans" className="mt-4 inline-flex items-center gap-2 rounded-full bg-violet px-4 py-2.5 text-sm font-semibold text-white">
        {en ? "View plans" : "دیدن پلن‌ها"}<ArrowForwardIcon width={17} height={17} />
      </Link>
    </section>}

    {active.map((subscription) => {
      const used = consumed.get(subscription.id) ?? { public_chat: 0, conversation: 0, writing_53: 0, writing_54: 0 };
      const tokenCount = Math.max(Number(subscription.used_tokens ?? 0), tokenTotals.get(subscription.id) ?? 0);
      const endTime = new Date(subscription.ends_at).getTime();
      const daysLeft = Math.max(0, Math.ceil((endTime - Date.parse(now)) / 86_400_000));
      const hasMiniQuotas = subscription.public_chat_remaining !== null;
      return <section key={subscription.id} className="space-y-3 rounded-[22px] border border-line bg-surface p-3.5 shadow-[0_8px_20px_#5c4d9010]">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-ink-soft">{en ? "Active subscription" : "اشتراک فعال"}</p>
            <h2 className="mt-1 text-xl font-extrabold">{subscription.plan_name}</h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{en ? "Active" : "فعال"}</span>
        </header>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-violet/5 p-3">
            <p className="text-xs text-ink-soft">{en ? "Valid until" : "اعتبار تا"}</p>
            <p className="mt-1 text-sm font-bold">{date(subscription.ends_at)}</p>
          </div>
          <div className="rounded-2xl bg-violet/5 p-3">
            <p className="text-xs text-ink-soft">{en ? "Days remaining" : "روز باقی‌مانده"}</p>
            <p className="mt-1 text-sm font-bold">{number(daysLeft)}</p>
          </div>
        </div>

        {hasMiniQuotas ? <div>
          <h3 className="mb-3 font-bold">{en ? "Questions and requests" : "سهمیهٔ سؤال‌ها و درخواست‌ها"}</h3>
          <div className="grid grid-cols-2 gap-2">
            {CAPABILITIES.map(({ key, fa, en: english }) => {
              const remaining = Math.max(0, Number(subscription[REMAINING[key]] ?? 0));
              const spent = used[key];
              const total = spent + remaining;
              const percent = total > 0 ? Math.min(100, (spent / total) * 100) : 0;
              const palette = {public_chat:["#fff1f6","#be7499","chat"],conversation:["#f3edfe","#9c77c8","speak"],writing_53:["#eff7ff","#648cc7","writing"],writing_54:["#edf9f5","#4f9c87","writing"]}[key];
              return <div key={key} className="rounded-[16px] border border-line p-2.5" style={{background:palette[0]}}>
                <Image src={`/ui-refresh/${palette[2]}.svg`} width={30} height={30} alt="" /><div className="mt-1 flex flex-col gap-1 text-xs">
                  <span className="font-medium">{en ? english : fa}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{en ? "Remaining" : "مانده"}: <b className="text-ink">{number(remaining)}</b></span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={en ? english : fa} aria-valuemin={0} aria-valuemax={total} aria-valuenow={spent}>
                  <div className="h-full rounded-full bg-violet transition-all" style={{ width: `${percent}%`, backgroundColor: palette[1] }} />
                </div>
                <p className="mt-1 text-[11px] text-ink-faint">{en ? `${number(spent)} used of ${number(total)}` : `${number(spent)} مصرف‌شده از ${number(total)}`}</p>
              </div>;
            })}
          </div>
        </div> : <Notice>{en ? "This plan uses a token balance rather than per-feature quotas." : "این اشتراک بر اساس موجودی توکن است و سهمیهٔ جداگانه برای هر قابلیت ندارد."}</Notice>}

        {!hasMiniQuotas && <div className="rounded-2xl bg-cream p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold">{en ? "AI tokens used" : "توکن مصرف‌شدهٔ هوش مصنوعی"}</h3>
            <span className="text-lg font-extrabold text-violet">{number(tokenCount)}</span>
          </div>
          <p className="mt-1 text-xs leading-5 text-ink-soft">{en ? "The Mini plan is mainly measured by the remaining requests above; it has no separate fixed token cap." : "سهمیهٔ اصلی پلن مینی با تعداد درخواست‌های باقی‌ماندهٔ بالا سنجیده می‌شود و سقف توکن جداگانه‌ای ندارد."}</p>
        </div>}
      </section>;
    })}

    <Link href="/account/receipts" className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold shadow-soft">
      <span>{en ? "Purchase receipts" : "رسیدهای خرید دستیار"}</span><ArrowForwardIcon width={18} height={18} />
    </Link>

    <div className="grid grid-cols-2 gap-3">
      <Link href="/ai-hub/chat" className="flex items-center justify-center gap-2 rounded-full bg-violet px-4 py-3 text-sm font-semibold text-white">{en ? "Open assistant" : "رفتن به دستیار"}</Link>
      <Link href="/ai-hub/plans" className="flex items-center justify-center gap-2 rounded-full border border-violet/35 px-4 py-3 text-sm font-semibold text-violet">{en ? "View plans" : "مدیریت پلن"}</Link>
    </div>
  </main>;
}
