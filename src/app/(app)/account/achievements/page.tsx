import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { Notice } from "@/components/ui/Notice";
import { DetailHero } from "../AccountDetailDesign";
import "../account-detail.css";
import { BADGES, currentByCategory } from "@/lib/achievements/definitions";
import { getAchievementStats } from "@/lib/achievements/queries";
import { formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getProfile } from "@/lib/profile";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.achievementsPage.title };
}

/** Real badges derived from existing progress data (lesson_progress, user_library, planner streak, course_reviews) — no separate achievements table needed. */
export default async function AchievementsPage() {
  const [{ m, locale }, profile, stats] = await Promise.all([getMessages(), getProfile(), getAchievementStats()]);
  if (isSupabaseConfigured && !profile) redirect("/auth/login?next=/account/achievements");
  const t = m.account.achievementsPage;
  const fa = locale === "fa";

  const current = currentByCategory(stats);
  const unlockedCount = BADGES.filter((b) => current[b.category] >= b.threshold).length;

  return (
    <div className="animate-fade-up kad-page">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <div className="kad-stack">
        <DetailHero art="xp" tone="gold" title={fa ? "نشان‌های یادگیری تو" : "Your learning badges"} body={t.subtitle}/>
        {!isSupabaseConfigured ? <Notice>{m.account.notConfigured}</Notice> : <>
          <section className="kad-achievement-progress">
            <div><strong>{t.unlocked.replace("{done}", formatNumber(unlockedCount, locale)).replace("{total}", formatNumber(BADGES.length, locale))}</strong><small>{new Intl.NumberFormat(fa ? "fa-IR" : "en-US", { style: "percent", maximumFractionDigits: 0 }).format(unlockedCount / BADGES.length)}</small></div>
            <progress value={unlockedCount} max={BADGES.length} aria-label={t.title}/>
          </section>
          <div className="kad-achievement-grid">
            {BADGES.map(({ key, Icon, category, threshold }) => {
              const value = Math.max(0, Math.min(current[category], threshold));
              const unlocked = value >= threshold;
              const badge = t.badges[key];
              return <article key={key} className="kad-achievement-card" data-unlocked={unlocked} data-category={category}>
                <div className="kad-achievement-top"><span className="kad-achievement-icon"><Icon width={24} height={24}/></span>
                  <span className="kad-badge" data-tone={unlocked ? "mint" : undefined}>{unlocked ? (fa ? "دریافت شد" : "Earned") : (fa ? "در مسیر" : "In progress")}</span></div>
                <strong>{badge.title}</strong><p>{badge.body}</p>
                <progress value={value} max={threshold} aria-label={badge.title}/>
                <small>{t.progress.replace("{done}", formatNumber(value, locale)).replace("{total}", formatNumber(threshold, locale))}</small>
              </article>;
            })}
          </div>
        </>}
      </div>
    </div>
  );
}
