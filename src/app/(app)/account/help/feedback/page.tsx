import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { PlatformFeedbackForm } from "@/components/feedback/FeedbackForms";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { DetailHero } from "../../AccountDetailDesign";
import "../../account-detail.css";

export const metadata: Metadata = { title: "KoreaFarsi feedback", robots: { index: false, follow: false } };

export default async function AppFeedbackPage() {
  const [{ m, locale }, user] = await Promise.all([getMessages(), getCurrentUser()]);
  const fa = locale === "fa";
  return <div className="animate-fade-up kad-page">
    <SubPageHeader title={fa ? "ثبت نظر" : "Share feedback"} backHref="/account/help" backLabel={m.account.helpPage.title}/>
    <div className="kad-stack">
      <DetailHero art="help" tone="rose" title={fa ? "کوریافارسی از نگاه تو" : "KoreaFarsi through your eyes"} body={fa ? "بازخوردت فقط برای تیم کوریافارسی ارسال می‌شه." : "Your feedback is private to the KoreaFarsi team."}/>
      <div className="kad-feedback-form"><PlatformFeedbackForm signedIn={Boolean(user)} locale={locale}/></div>
    </div>
  </div>;
}
