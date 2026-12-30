"use client";

import { useState } from "react";
import { StarIcon } from "@/components/icons";
import { CommentCard } from "@/components/ui/CommentCard";
import { submitProductReview, submitSiteFeedback, type FeedbackCategory } from "@/lib/feedback/actions";
import type { PublicProductReview } from "@/lib/feedback/queries";

function RatingPicker({ value, onChange, locale = "fa" }: { value: number; onChange: (value: number) => void; locale?: "fa" | "en" }) {
  return <div className="flex items-center gap-1" role="group" aria-label={locale === "fa" ? "امتیاز از یک تا پنج" : "Rate from one to five"}>
    {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => onChange(n)} aria-label={locale === "fa" ? `${n} ستاره` : `${n} stars`} aria-pressed={value === n} className="rounded-md p-1 text-[#e6b62d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"><StarIcon width={25} height={25} fill={n <= value ? "currentColor" : "none"} className={n <= value ? "" : "text-line"} /></button>)}
  </div>;
}

const field = "w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-teal focus:ring-4 focus:ring-teal/15";

export function PlatformFeedbackForm({ signedIn, locale = "fa" }: { signedIn: boolean; locale?: "fa" | "en" }) {
  const L = (fa: string, en: string) => locale === "fa" ? fa : en;
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState<FeedbackCategory>("suggestion");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    const result = await submitSiteFeedback(rating, category, body);
    setBusy(false);
    if (!result.ok) return setMessage(result.error === "login" ? L("برای ثبت بازخورد اول وارد حسابت شو.", "Sign in before sending feedback.") : L("ثبت بازخورد انجام نشد. کمی بعد دوباره امتحان کن.", "Could not send feedback. Try again shortly."));
    setMessage(L("مرسی که نظرت رو گفتی؛ بازخوردت ثبت شد.", "Thanks! Your feedback was saved.")); setBody("");
  }
  return <section className="rounded-[26px] border border-line bg-surface p-5 shadow-soft sm:p-7" dir={locale === "fa" ? "rtl" : "ltr"}>
    <h2 className="text-xl font-extrabold text-ink">{L("نظرت دربارهٔ کوریا فارسی چیه؟", "What do you think of KoreaFarsi?")}</h2>
    <p className="mt-1 text-sm leading-6 text-ink-soft">{L("امتیازت و هر پیشنهادی داری برامون بنویس؛ این بازخورد فقط برای تیم ماست.", "Rate your experience and share suggestions privately.")}</p>
    {signedIn ? <form onSubmit={submit} className="mt-5 grid gap-4">
      <label className="grid gap-1.5 text-sm font-semibold text-ink-soft">{L("امتیاز تو", "Your rating")}<RatingPicker value={rating} onChange={setRating} locale={locale} /></label>
      <label className="grid gap-1.5 text-sm font-semibold text-ink-soft">{L("موضوع بازخورد", "Feedback topic")}<select className={field} value={category} onChange={(e) => setCategory(e.target.value as FeedbackCategory)}><option value="suggestion">{L("پیشنهاد", "Suggestion")}</option><option value="praise">{L("نظر مثبت", "Praise")}</option><option value="issue">{L("مشکل یا انتقاد", "Issue or concern")}</option><option value="other">{L("موارد دیگر", "Other")}</option></select></label>
      <label className="grid gap-1.5 text-sm font-semibold text-ink-soft">{L("پیامت", "Your message")}<textarea className={`${field} min-h-28 resize-y leading-7`} maxLength={2000} required value={body} onChange={(e) => setBody(e.target.value)} placeholder={L("هر چیزی دوست داری بهمون بگو…", "What would you like to share?")} /></label>
      {message && <p role="status" className="text-sm text-teal-deep">{message}</p>}
      <button disabled={busy || body.trim().length < 3} className="justify-self-start rounded-full bg-violet px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? L("در حال ثبت…", "Submitting…") : L("ثبت بازخورد", "Submit feedback")}</button>
    </form> : <p className="mt-4 rounded-xl bg-cream p-4 text-sm text-ink-soft">{L("برای ثبت بازخورد وارد حساب کاربریت شو.", "Sign in to leave feedback.")}</p>}
  </section>;
}

export function ProductReviewSection({ productId, slug, reviews, canReview, own, locale }: { productId: string; slug: string; reviews: PublicProductReview[]; canReview: boolean; own: PublicProductReview | null; locale: "fa" | "en"; }) {
  const [rating, setRating] = useState(own?.rating ?? 5);
  const [body, setBody] = useState(own?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const fa = locale !== "en";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    const result = await submitProductReview(productId, slug, rating, body);
    setBusy(false);
    if (!result.ok) return setMessage(result.error === "not_purchased" ? (fa ? "ثبت نظر برای خریدارهای این محصول فعاله." : "Reviews are available to verified buyers.") : (fa ? "ثبت نظر انجام نشد. دوباره امتحان کن." : "Could not save your review. Please try again."));
    setMessage(fa ? "نظرت ثبت شد؛ ممنون از وقتی که گذاشتی." : "Your review is saved. Thanks for sharing!");
  }
  return <section className="mt-10 rounded-[28px] border border-white/10 bg-white/[0.045] p-5 sm:p-7" dir={fa ? "rtl" : "ltr"}>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold tracking-wide text-[#6FF3EE]">{fa ? "تجربهٔ خریدارها" : "BUYER EXPERIENCES"}</p><h2 className="mt-1 text-2xl font-black text-white">{fa ? "نظرهای این محصول" : "Product reviews"}</h2></div>{reviews.length > 0 && <div className="rounded-2xl bg-white/10 px-4 py-2 text-white"><b className="text-xl">{average.toFixed(1)}</b><span className="mx-2 text-[#e6b62d]">★★★★★</span><small className="text-[#C9BEE3]">{reviews.length}</small></div>}</div>
    {canReview && <form onSubmit={submit} className="mt-5 rounded-[22px] border border-white/10 bg-white/[0.06] p-4"><p className="text-sm font-bold text-white">{own ? (fa ? "ویرایش نظرت" : "Edit your review") : (fa ? "خریدت چطور بود؟" : "How was your purchase?")}</p><RatingPicker value={rating} onChange={setRating} /><textarea className="mt-3 min-h-24 w-full rounded-2xl border border-white/10 bg-[#21193A] px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-[#A99FC4] focus:border-[#6FF3EE]" maxLength={2000} required value={body} onChange={(e) => setBody(e.target.value)} placeholder={fa ? "تجربه‌ات از خرید و محصول رو بنویس…" : "Share your experience with this product…"} />{message && <p role="status" className="mt-2 text-sm text-[#6FF3EE]">{message}</p>}<button disabled={busy || body.trim().length < 3} className="mt-3 rounded-full bg-white px-5 py-2 text-sm font-bold text-[#1C1336] disabled:opacity-50">{busy ? (fa ? "در حال ثبت…" : "Saving…") : (fa ? "ثبت نظر" : "Submit review")}</button></form>}
    {!canReview && <p className="mt-4 text-sm text-[#C9BEE3]">{fa ? "نظر خرید برای مشتری‌های این محصول فعاله." : "Only verified buyers can review this product."}</p>}
    {reviews.length ? <ul className="mt-5 grid gap-3">{reviews.map((review, index) => <li key={review.id}><CommentCard author={review.reviewer_name} avatarKey={review.reviewer_avatar_key} body={review.body} rating={review.rating} date={new Date(review.created_at).toLocaleDateString(fa ? "fa-IR" : "en-US")} accent={index % 2 === 0} /></li>)}</ul> : <p className="mt-5 rounded-2xl bg-white/[0.05] p-4 text-center text-sm text-[#C9BEE3]">{fa ? "هنوز نظری برای این محصول ثبت نشده." : "No reviews yet. Be the first to share your experience."}</p>}
  </section>;
}
