"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { StatusScreen } from "@/components/auth/StatusScreen";
import { ShieldIcon, AccountIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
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

  const footer = (
    <>
    <Link href="/home" className="mt-6 inline-block text-sm font-semibold text-violet-deep hover:underline">
      {t.back}
    </Link>
    <p className="mt-4 text-sm text-ink-soft">
      {t.notYou}{" "}
      <button type="button" onClick={signOut} className="font-semibold text-violet-deep hover:underline">
        {t.signOut}
      </button>
    </p>
    </>
  );

  const support = (
    <p className="mt-2 flex flex-wrap justify-center gap-1.5 text-xs font-semibold [&>a]:rounded-xl [&>a]:border [&>a]:border-[#e8e4f0] [&>a]:bg-white [&>a]:px-2 [&>a]:py-1.5">
      {CONTACT.telegram && (
        <a href={CONTACT_LINKS.telegram(CONTACT.telegram)} target="_blank" rel="noreferrer" className="text-violet-deep hover:underline">
          {fa ? "تلگرام" : "Telegram"}
        </a>
      )}
      {CONTACT.email && (
        <a href={CONTACT_LINKS.email(CONTACT.email)} className="text-violet-deep hover:underline">
          {fa ? "ایمیل" : "Email"}
        </a>
      )}
      <Link href="/account/help/tickets" className="text-violet-deep">{fa ? "تیکت پشتیبانی" : "Support ticket"}</Link>
    </p>
  );

  if (step !== "activate") {
    const platform = m.devices.platform[thisPlatform];
    const screens = {
      revoked: { title: t.revokedTitle, body: t.revokedBody },
      taken: { title: t.takenTitle, body: fmt(t.takenBody, { device: activeDevices.filter(Boolean).join("، ") || m.devices.page.unknown, limit }) },
      wrongPlatform: { title: t.wrongPlatformTitle, body: fmt(t.wrongPlatformBody, { mode: m.devices.platformMode[platformMode], platform }) },
      platformTaken: { title: t.platformTakenTitle, body: fmt(t.platformTakenBody, { platform }) },
    } as const;
    return (
      <StatusScreen icon={<ShieldIcon width={30} height={30} />} title={screens[step].title}>
        <p>{screens[step].body}</p>
        {support}
        {footer}
      </StatusScreen>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[398px] text-ink">
      <div className="text-center">
        <Image src="/ui-refresh/licence.svg" width={228} height={170} alt="" className="mx-auto h-[146px] w-auto" />
        <h1 className="mt-1 font-display text-[25px] font-extrabold">{t.title}</h1>
        <p className="mx-auto mt-2 max-w-[320px] text-[13px] leading-6 text-ink-soft">{fa ? "برای دسترسی به دوره‌هات روی این دستگاه، کد لایسنس شخصی‌ات رو وارد کن." : "Enter your personal licence code to access your courses on this device."}</p>
      </div>
      <section className="mt-4 flex items-center gap-3 rounded-[19px] border border-line bg-white p-3 shadow-[0_8px_20px_#6252960b]">
        <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-indigo-soft text-indigo-deep"><AccountIcon width={21} height={21}/></span>
        <div className="min-w-0 flex-1"><p className="text-[11px] text-ink-faint">{m.devices.page.holder}</p><p className="break-words text-sm font-bold">{holderName}</p></div>
        <span className="max-w-[42%] rounded-[10px] bg-gold-soft px-2 py-1.5 text-center text-[11px] font-semibold text-gold-deep">{limit}</span>
      </section>
      <form onSubmit={onActivate} noValidate className="mt-4 flex flex-col gap-3 text-start">
        <Field label={t.codeLabel} className="auth-approved-field" ltr autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="KF-XXXX-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
        <section className="rounded-[18px] border border-[#e3ebe9] bg-[linear-gradient(135deg,#fff_60%,#f0faf7)] p-3 shadow-[0_7px_17px_#53917c0a]">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[#def3ed] text-teal-deep"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.7"/><path d="M10 5h4m-3 13.5h2"/></svg></span>
            <div className="min-w-0"><p className="text-[11px] text-ink-faint">{fa ? "دستگاه فعلی" : "Current device"}</p><p className="break-words text-sm font-bold" dir="auto">{thisDevice || m.devices.page.unknown}</p></div>
          </div>
          <label className="mt-3 flex cursor-pointer items-start gap-2 border-t border-[#e8efeb] pt-3 text-[12px] leading-6 text-ink-soft">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 size-4 shrink-0 accent-violet" />
            <span>{t.confirm}</span>
          </label>
        </section>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" variant="primary" loading={loading} className="rounded-[16px]! bg-[linear-gradient(105deg,#5369be,#687dce)]">{t.activate}</Button>
      </form>
      <p className="mt-2 text-center text-[11px] text-ink-faint">{fa ? "بقیهٔ بخش‌های اپ بدون لایسنس هم در دسترس هستن." : "Other app sections are available without a licence."}</p>
      <aside className="mt-4 rounded-[16px] border border-[#eeebf4] bg-[#faf9fd] p-3 text-center">
        <p className="text-xs font-bold">{fa ? "کد لایسنس رو نداری؟" : "Don't have the licence code?"}</p>
        <p className="mt-1 text-[11px] leading-6 text-ink-soft">{t.noCode}</p>
        {support}
      </aside>
      <div className="text-center">{footer}</div>
    </div>
  );
}
