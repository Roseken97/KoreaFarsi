"use client";

import Link from "next/link";
import Image from "next/image";
import { ApprovedArrow } from "@/components/auth/ApprovedAuth";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CONTACT, CONTACT_LINKS } from "@/config/contact";
import { licenceLimitText, type DevicePlatform, type PlatformMode } from "@/lib/devices/limits";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { asciiDigits } from "@/lib/licences/code";
import { createClient } from "@/lib/supabase/client";
import { activateLicence } from "./actions";

/**
 * Licence code + this device → the licence is activated here. If every device slot of the
 * licence is taken, or it is revoked, only support can help.
 */
export function VerifyDeviceForm({
  next,
  holderName,
  revoked,
  thisDevice,
  maxDevices,
  platformMode,
  thisPlatform,
  activeDevices,
}: {
  next: string;
  holderName: string;
  revoked: boolean;
  thisDevice: string;
  maxDevices: 1 | 2;
  platformMode: PlatformMode;
  thisPlatform: DevicePlatform;
  activeDevices: string[];
}) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const fa = locale !== "en";
  const t = m.devices.verify;
  const limit = licenceLimitText(m, maxDevices, platformMode);
  const [step, setStep] = useState<"activate" | "taken" | "revoked" | "wrongPlatform" | "platformTaken">(revoked ? "revoked" : "activate");
  const [code, setCode] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onActivate(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return setError(t.codeRequired);
    if (!confirmed) return setError(t.confirmRequired);
    setLoading(true);
    setError("");
    const result = await activateLicence(asciiDigits(code));
    if (result === "ok") {
      router.replace(next);
      router.refresh();
      return;
    }
    setLoading(false);
    if (result === "device_taken") return setStep("taken");
    if (result === "wrong_platform") return setStep("wrongPlatform");
    if (result === "platform_taken") return setStep("platformTaken");
    if (result === "revoked") return setStep("revoked");
    setError(result === "invalid_code" ? t.invalidCode : t.generic);
  }

  async function signOut() {
    // "local": only this browser. The default would sign the licensed device out too.
    await createClient().auth.signOut({ scope: "local" });
    router.replace("/auth/welcome");
    router.refresh();
  }

  const support = (
    <aside className="support">
      <b>{fa ? "کد لایسنس رو نداری؟" : "Don’t have a licence code?"}</b>
      <p>{fa ? "بعد از تأیید خرید، پشتیبانی کوریافارسی کد رو برات می‌فرسته." : "After your purchase is confirmed, KoreaFarsi support will send you the code."}</p>
      <div className="links">
        {CONTACT.telegram && <a href={CONTACT_LINKS.telegram(CONTACT.telegram)} target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="m3 11 18-8-4 18-6-5-4 2 1-5zM8 13l9-6-6 9"/></svg>{fa ? "تلگرام" : "Telegram"}</a>}
        {CONTACT.email && <a href={CONTACT_LINKS.email(CONTACT.email)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>{fa ? "ایمیل" : "Email"}</a>}
        <Link href="/account/help/tickets"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2Z"/><path d="M15 5v3m0 3v2m0 3v3"/></svg>{fa ? "تیکت پشتیبانی" : "Support ticket"}</Link>
      </div>
    </aside>
  );

  const footer = <footer className="footer">{t.notYou}{" "}<button type="button" onClick={signOut}>{t.signOut}</button></footer>;

  const platform = m.devices.platform[thisPlatform];
  const screens = {
    revoked: { title: t.revokedTitle, body: t.revokedBody },
    taken: { title: t.takenTitle, body: fmt(t.takenBody, { device: activeDevices.filter(Boolean).join("، ") || m.devices.page.unknown, limit }) },
    wrongPlatform: { title: t.wrongPlatformTitle, body: fmt(t.wrongPlatformBody, { mode: m.devices.platformMode[platformMode], platform }) },
    platformTaken: { title: t.platformTakenTitle, body: fmt(t.platformTakenBody, { platform }) },
  } as const;

  return (
    <div className="kf-licence-exact" lang={locale} dir={fa ? "rtl" : "ltr"}>
      <div className="glow"/><div className="ring"/>
      <header className="top"><Link className="back" href="/home" aria-label={t.back}><ApprovedArrow chevron/></Link><span className="eyebrow">{fa ? "دسترسی به دوره‌ها" : "Course access"}</span></header>
      <section className="hero">
        <div className="illustration" aria-hidden="true"><Image src="/approved-auth/licence-illustration.svg" alt="" width={212} height={157} unoptimized priority/></div>
        <h1>{step === "activate" ? t.title : screens[step].title}</h1>
        {step === "activate" ? <p>{fa ? <>برای دسترسی به دوره‌هات روی این دستگاه،<br/>کد لایسنس شخصی‌ات رو وارد کن.</> : <>To access your courses on this device,<br/>enter your personal licence code.</>}</p> : <p>{screens[step].body}</p>}
      </section>
      {step === "activate" && <>
        <section className="licence-summary" aria-label={fa ? "اطلاعات لایسنس" : "Licence information"}>
          <div className="tiny-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6 16c1-3 5-3 6 0m3-6h3m-3 4h3"/></svg></div>
          <div className="summary-main"><p className="micro">{fa ? "صاحب لایسنس" : "Licence holder"}</p><p className="strong">{holderName}</p></div><span className="limit">{limit}{fa && platformMode === "any" ? " مجاز" : ""}</span>
        </section>
        <form className="form" onSubmit={onActivate} noValidate>
          <div className="field"><label htmlFor="licence-code">{t.codeLabel}</label><div className="input"><input id="licence-code" placeholder="KF-XXXX-XXXX-XXXX" dir="ltr" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)}/></div></div>
          <section className="device-card"><div className="devinfo"><div className="device-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">{thisPlatform === "mobile" ? <><rect x="7" y="2.5" width="10" height="19" rx="2.7"/><path d="M10 5h4m-3 13.5h2"/></> : <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>}</svg></div><div><p className="micro">{fa ? "دستگاه فعلی" : "Current device"}</p><p className="strong" dir="auto">{thisDevice || m.devices.page.unknown}</p></div></div><label className="checkbox"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)}/><span>{t.confirm}</span></label></section>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={loading} aria-busy={loading || undefined}>{loading ? <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" role="status"/> : <>{t.activate} <ApprovedArrow/></>}</button>
        </form>
        <p className="notice">{fa ? "بقیهٔ بخش‌های اپ بدون لایسنس هم در دسترس هستن." : "The other app sections are available without a licence."}</p>
      </>}
      {support}
      {footer}
    </div>
  );
}
