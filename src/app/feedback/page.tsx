import type { Metadata } from "next";
import { SitePage } from "@/components/site/SitePage";
import { PlatformFeedbackForm } from "@/components/feedback/FeedbackForms";
import { pageMetadata } from "@/lib/seo";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  return pageMetadata({ locale, path: "/feedback", title: locale === "en" ? "Share feedback" : "نظرت دربارهٔ کوریا فارسی", description: locale === "en" ? "Rate KoreaFarsi and share your suggestions." : "به کوریا فارسی امتیاز بده و پیشنهادهایت را با ما در میان بگذار." });
}

export default async function FeedbackPage() {
  const user = await getCurrentUser();
  return <SitePage><div className="mx-auto max-w-3xl px-5 pt-12 pb-24 sm:px-6"><p className="text-xs font-extrabold tracking-wide text-[#6FF3EE]">KOREAFARSI</p><h1 className="mt-2 text-3xl font-black text-white">صدای تو کمک می‌کنه بهتر بشیم</h1><p className="mt-2 mb-7 text-sm leading-7 text-[#C9BEE3]">از تجربه‌ات در سایت و اپلیکیشن بگو. این پیام برای تیم کوریا فارسی فرستاده می‌شه و عمومی نمایش داده نمی‌شه.</p><PlatformFeedbackForm signedIn={Boolean(user)} /></div></SitePage>;
}
