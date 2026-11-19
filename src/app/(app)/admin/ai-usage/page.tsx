import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAiUsageReport, type Totals } from "@/lib/ai-usage/report";
import { getMessages } from "@/lib/i18n/server";
import { appAdminAccess } from "../guard";
import { BudgetForm } from "./BudgetForm";
import { ModelsForm } from "./ModelsForm";
import { PRACTICE_AI_DAILY } from "@/lib/practice/ai-limits";
import { ProviderProbe } from "./ProviderProbe";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "AI usage", robots: { index: false } };

const MODE_LABEL: Record<string, [string, string]> = {
  ask: ["چت هوشمند", "Smart chat"],
  talk: ["مکالمه", "Conversation"],
  coach: ["تصحیح صدا و سؤال جمله", "Voice coach"],
  practice: ["تمرین‌ها (توضیح و گزارش)", "Practice (help & reports)"],
  vocab: ["ساخت واژگان (ادمین)", "Vocabulary drafts (admin)"],
};
const MODE_COLOR: Record<string, string> = { ask: "bg-blush", talk: "bg-indigo-deep", coach: "bg-teal", practice: "bg-sky", vocab: "bg-gold-deep" };

/** Admin → AI usage: tokens used, what's left of the budget, who used the AI, and the provider's own balance if it reports one. */
export default async function AiUsagePage() {
  const [{ locale }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/ai-usage")]);
  const fa = locale !== "en";
  const L = (a: string, b: string) => (fa ? a : b);
  if (access !== "ok") return <Notice tone={access === "forbidden" ? "error" : undefined}>{L("دسترسی ندارید.", "No access.")}</Notice>;

  const r = await getAiUsageReport().catch((e: unknown) => (e instanceof Error ? e.message : "error"));
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const num = (v: number) => nf.format(v);
  const short = (v: number) => (v >= 1e6 ? `${nf.format(Math.round(v / 1e5) / 10)}${L(" میلیون", "M")}` : v >= 1e4 ? `${nf.format(Math.round(v / 100) / 10)}${L(" هزار", "K")}` : nf.format(v));
  const date = (iso: string) => new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeZone: "Asia/Tehran" }).format(new Date(iso));

  if (!r || typeof r === "string") {
    return (
      <div dir={fa ? "rtl" : "ltr"} className="max-w-3xl p-4">
        <AdminNav active="aiusage" />
        <Notice tone="error">{L("گزارش خوانده نشد", "Could not load the report")}{typeof r === "string" ? `: ${r}` : ""}</Notice>
      </div>
    );
  }

  const left = r.budget && r.sinceBudget ? Math.max(0, r.budget.tokens - r.sinceBudget.tokens) : null;
  const pct = r.budget && r.budget.tokens > 0 && r.sinceBudget ? Math.min(100, Math.round((r.sinceBudget.tokens / r.budget.tokens) * 100)) : 0;
  const daysLeft = left !== null && r.avgPerDay7 > 0 ? Math.floor(left / r.avgPerDay7) : null;
  const maxDay = Math.max(1, ...r.days.map((d) => d.tokens));

  return (
    <div dir={fa ? "rtl" : "ltr"} className="max-w-3xl space-y-5 p-4">
      <AdminNav active="aiusage" />
      <div>
        <h1 className="text-2xl font-bold text-ink">{L("مصرف توکن هوش مصنوعی", "AI usage & tokens")}</h1>
        <p className="mt-1 text-sm leading-6 text-ink-soft">
          {L(
            "هر درخواست به هوش مصنوعی (چت، مکالمه، تصحیح صدا، ساخت واژگان) با تعداد توکنش ثبت می‌شود. ثبت از امروز شروع شده؛ مصرف قبل از آن در این آمار نیست.",
            "Every AI call (chat, conversation, voice coach, vocabulary drafts) is logged with its tokens. Logging started with this page; earlier usage isn't included.",
          )}
        </p>
      </div>

      {/* Budget */}
      <section className="rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-semibold text-ink">{L("اعتبار توکن", "Token budget")}</h2>
        {r.budget && r.budget.tokens > 0 && r.sinceBudget ? (
          <>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[12px] text-ink-soft">{L("باقی‌مانده", "Left")}</p>
                <p className="font-display text-3xl font-bold text-ink">{short(left ?? 0)}</p>
              </div>
              <p className="text-sm text-ink-soft">
                {L("مصرف‌شده", "Used")} {short(r.sinceBudget.tokens)} {L("از", "of")} {short(r.budget.tokens)} ({num(pct)}٪)
              </p>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-surface-muted">
              <div className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-orange-500" : "bg-teal-500"}`} style={{ width: `${Math.max(pct, r.sinceBudget.tokens ? 1 : 0)}%` }} />
            </div>
            <p className="mt-2 text-[12px] leading-6 text-ink-soft">
              {L("شمارش از", "Counted since")} {date(r.budget.since)}
              {daysLeft !== null && ` · ${L(`با مصرف هفته‌ی اخیر حدود ${num(daysLeft)} روز دیگر کافی است`, `at last week's pace, about ${num(daysLeft)} more days`)}`}
              {r.budget.note && ` · ${r.budget.note}`}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">{L("هنوز مقدار اعتبار خریداری‌شده را وارد نکرده‌اید. پایین همین صفحه واردش کنید تا باقی‌مانده حساب شود.", "No budget set yet. Enter the tokens you bought below to see what's left.")}</p>
        )}
      </section>

      {/* What the provider itself logged for the key: every request, its tokens and its cost. */}
      <section className="rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-semibold text-ink">{L("مصرف واقعی طبق سرویس‌دهنده (token.club)", "Actual usage per the provider (token.club)")}</h2>
        {r.providerUsage.ok ? (
          <>
            <p className="mt-1 text-[12px] leading-6 text-ink-soft">
              {L(
                "این اعداد مستقیم از گزارش مصرف token.club خوانده می‌شوند و همه‌ی درخواست‌های این کلید را شامل می‌شوند (از جمله تست مدل‌ها).",
                "Read straight from token.club's usage log; includes every request made with this key (model tests too).",
              )}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  [L("امروز", "Today"), r.providerUsage.today],
                  [L("۷ روز اخیر", "Last 7 days"), r.providerUsage.week],
                  [L("۳۰ روز اخیر", "Last 30 days"), r.providerUsage.month],
                ] as const
              ).map(([label, t]) => (
                <div key={label} className="rounded-field bg-surface-muted p-3">
                  <p className="text-[12px] text-ink-soft">{label}</p>
                  <p className="mt-1 font-display text-xl font-bold text-ink">{short(t.total)}</p>
                  <p className="text-[12px] text-ink-soft">{L("توکن", "tokens")}</p>
                  <ul className="mt-1.5 space-y-0.5 text-[12px] text-ink">
                    <li>
                      {L("هزینه", "Cost")}: <b dir="ltr">{nf.format(Math.round(t.cost * 100) / 100)} {r.providerUsage.ok ? r.providerUsage.currency : ""}</b>
                    </li>
                    <li>
                      {L("درخواست", "Requests")}: {num(t.requests)}
                      {t.failed ? ` (${num(t.failed)} ${L("ناموفق", "failed")})` : ""}
                    </li>
                    <li>
                      {L("ورودی", "In")}: {short(t.prompt)} · {L("خروجی", "Out")}: {short(t.completion)}
                    </li>
                    {t.cached + t.reasoning > 0 && (
                      <li>
                        {L("کش", "Cached")}: {short(t.cached)} · {L("فکر کردن", "Reasoning")}: {short(t.reasoning)}
                      </li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
            {r.providerUsage.byModel.length > 0 && (
              <table className="mt-3 w-full text-sm">
                <thead className="text-[12px] text-ink-soft">
                  <tr>
                    <th className="pb-1 text-start font-medium">{L("مدل (۳۰ روز)", "Model (30 days)")}</th>
                    <th className="pb-1 text-end font-medium">{L("درخواست", "Requests")}</th>
                    <th className="pb-1 text-end font-medium">{L("توکن", "Tokens")}</th>
                    <th className="pb-1 text-end font-medium">{L("هزینه", "Cost")}</th>
                  </tr>
                </thead>
                <tbody>
                  {r.providerUsage.byModel.map((m) => (
                    <tr key={m.model} className="border-t border-line/70">
                      <td className="py-1.5" dir="ltr">
                        {m.model}
                      </td>
                      <td className="py-1.5 text-end">{num(m.requests)}</td>
                      <td className="py-1.5 text-end">{short(m.total)}</td>
                      <td className="py-1.5 text-end" dir="ltr">
                        {nf.format(Math.round(m.cost * 100) / 100)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-2 text-[11px] leading-5 text-ink-faint">
              {L(`${num(r.providerUsage.fetched)} درخواست خوانده شد`, `${num(r.providerUsage.fetched)} requests read`)}
              {r.providerUsage.oldest && ` · ${L("قدیمی‌ترین", "oldest")}: ${date(r.providerUsage.oldest)}`}
              {!r.providerUsage.complete && ` · ${L("ممکن است درخواست‌های قدیمی‌تر از این شمرده نشده باشند", "older requests may not be counted")}`}
              {` · ${L("واحد هزینه همان است که token.club گزارش می‌دهد؛ یک بار با پنل خودشان مقایسه کنید.", "cost is in the provider's own unit; compare once with their dashboard.")}`}
            </p>
            {r.providerUsage.meta && r.providerUsage.meta !== "{}" && (
              <p className="mt-1 text-[10px] break-all text-ink-faint" dir="ltr">
                {r.providerUsage.meta}
              </p>
            )}
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">
            {L("گزارش مصرف از سرویس‌دهنده خوانده نشد", "Couldn't read the provider's usage log")}: <span dir="ltr">{r.providerUsage.reason}</span>
          </p>
        )}
      </section>

      {/* Provider */}
      <section className="rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-semibold text-ink">{L("موجودی در سرویس‌دهنده‌ی API", "Balance at the API provider")}</h2>
        {r.provider.ok ? (
          <ul className="mt-2 space-y-1 text-sm text-ink">
            {r.provider.left !== null && (
              <li>
                {L("باقی‌مانده", "Left")}: <b>${r.provider.left.toFixed(2)}</b>
              </li>
            )}
            {r.provider.used !== null && (
              <li>
                {L("مصرف‌شده", "Used")}: ${r.provider.used.toFixed(2)}
              </li>
            )}
            {r.provider.total !== null && (
              <li>
                {L("کل اعتبار", "Total")}: ${r.provider.total.toFixed(2)}
              </li>
            )}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            {r.provider.reason === "direct"
              ? L("کلید مستقیم Anthropic است؛ موجودی را فقط در کنسول Anthropic می‌شود دید.", "This is a direct Anthropic key; its balance is only shown in the Anthropic console.")
              : L("سرویس‌دهنده‌ی API موجودی را از طریق API گزارش نمی‌کند. موجودی دلاری را در پنل سرویس‌دهنده ببینید؛ این صفحه مصرف را از روی درخواست‌های خود اپ می‌شمارد.", "The provider doesn't report the balance through its API. Check it in the provider's dashboard; this page counts usage from the app's own calls.")}
          </p>
        )}
        <ProviderProbe fa={fa} />
      </section>

      {/* Totals */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(
          [
            [L("امروز", "Today"), r.today],
            [L("۷ روز اخیر", "Last 7 days"), r.week],
            [L("۳۰ روز اخیر", "Last 30 days"), r.month],
          ] as [string, Totals][]
        ).map(([label, t]) => (
          <div key={label} className="rounded-card bg-surface p-4 shadow-soft">
            <p className="text-[12px] text-ink-soft">{label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{short(t.tokens)}</p>
            <p className="text-[12px] text-ink-soft">{L("توکن", "tokens")}</p>
            <ul className="mt-2 space-y-0.5 text-[12px] text-ink">
              <li>{L("درخواست", "Calls")}: {num(t.calls)}{t.failed ? ` (${num(t.failed)} ${L("ناموفق", "failed")})` : ""}</li>
              <li>{L("کاربر عضو", "Members")}: {num(t.members)} · {L("مهمان", "Guests")}: {num(t.guests)}</li>
              <li>{L("ورودی", "In")}: {short(t.input + t.cacheRead + t.cacheWrite)} · {L("خروجی", "Out")}: {short(t.output)}</li>
            </ul>
          </div>
        ))}
      </section>

      {/* Daily chart */}
      <section className="rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-semibold text-ink">{L("مصرف روزانه (۱۴ روز اخیر)", "Daily usage (last 14 days)")}</h2>
        <div dir="ltr" className="mt-4 flex h-40 items-end gap-1.5">
          {r.days.map((d) => (
            <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.day}: ${num(d.tokens)} · ${num(d.calls)}`}>
              <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(d.tokens / maxDay) * 100}%`, minHeight: d.tokens ? 3 : 0 }}>
                {Object.entries(d.byMode).map(([mode, tok]) => (
                  <div key={mode} className={MODE_COLOR[mode] ?? "bg-ink-faint"} style={{ height: `${(tok / d.tokens) * 100}%` }} />
                ))}
              </div>
              <span className="text-[9px] text-ink-faint">{d.day.slice(8)}</span>
            </div>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-3 text-[12px] text-ink-soft">
          {Object.keys(MODE_LABEL).map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-sm ${MODE_COLOR[k]}`} />
              {MODE_LABEL[k][fa ? 0 : 1]}
            </li>
          ))}
        </ul>
      </section>

      {/* By section */}
      <section className="rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-semibold text-ink">{L("بر اساس بخش (۳۰ روز)", "By section (30 days)")}</h2>
        <table className="mt-3 w-full text-sm">
          <thead className="text-[12px] text-ink-soft">
            <tr>
              <th className="pb-2 text-start font-medium">{L("بخش", "Section")}</th>
              <th className="pb-2 text-end font-medium">{L("درخواست", "Calls")}</th>
              <th className="pb-2 text-end font-medium">{L("توکن", "Tokens")}</th>
              <th className="pb-2 text-end font-medium">{L("سقف روزانه هر نفر", "Daily cap / person")}</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(MODE_LABEL).map((k) => (
              <tr key={k} className="border-t border-line/70">
                <td className="py-2">{MODE_LABEL[k][fa ? 0 : 1]}</td>
                <td className="py-2 text-end">{num(r.modes30[k]?.calls ?? 0)}</td>
                <td className="py-2 text-end">{short(r.modes30[k]?.tokens ?? 0)}</td>
                <td className="py-2 text-end text-ink-soft">{k === "vocab" ? "—" : k === "practice" ? num(PRACTICE_AI_DAILY) : num(r.limits[k as "ask" | "talk" | "coach"])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Top users */}
      <section className="rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-semibold text-ink">{L("بیشترین مصرف (۳۰ روز)", "Top users (30 days)")}</h2>
        {r.top.length ? (
          <ol className="mt-3 space-y-2 text-sm">
            {r.top.map((u, i) => (
              <li key={u.userId} className="flex items-center gap-3">
                <span className="w-5 text-ink-faint">{num(i + 1)}</span>
                <Link href={`/admin/users/${u.userId}`} className="min-w-0 flex-1 truncate font-medium text-ink hover:underline">
                  {u.name || u.userId.slice(0, 8)}
                </Link>
                <span className="text-ink-soft">{num(u.calls)} {L("درخواست", "calls")}</span>
                <span className="w-20 text-end font-semibold">{short(u.tokens)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">{L("هنوز مصرفی ثبت نشده.", "No usage logged yet.")}</p>
        )}
      </section>

      <ModelsForm fa={fa} models={r.models} />

      <BudgetForm fa={fa} tokens={r.budget?.tokens ?? 0} note={r.budget?.note ?? ""} />
    </div>
  );
}
