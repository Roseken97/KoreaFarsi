"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { StatusScreen } from "@/components/auth/StatusScreen";
import { MailIcon, ShieldIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { CONTACT, CONTACT_LINKS } from "@/config/contact";
import { DEVICE_REPLACEMENTS, DEVICE_SLOTS } from "@/lib/devices/limits";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { createClient } from "@/lib/supabase/client";
import { registerThisDevice } from "./actions";

type Device = { id: string; label: string; lastSeenAt: string };

/** Persian and Arabic-Indic digits from a phone keyboard → ASCII, so "۱۲۳۴۵۶" is accepted. */
const asciiDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

/**
 * Email code → device seat. The code signs this browser in again with an
 * "otp" method in its token, which register_device() requires.
 */
export function VerifyDeviceForm({ email, next, devices, replacementsUsed }: { email: string; next: string; devices: Device[]; replacementsUsed: number }) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const t = m.devices.verify;
  const [step, setStep] = useState<"start" | "code" | "replace" | "limit">("start");
  const [code, setCode] = useState("");
  const [replaceId, setReplaceId] = useState(devices[0]?.id ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const emailLtr = `⁦${email}⁩`;

  async function sendCode() {
    setLoading(true);
    setError("");
    // The email carries a code if the Magic Link template has {{ .Token }}, and a link either way.
    // The link signs in through /auth/callback and lands back here, where the effect below registers the device.
    const back = `/auth/verify-device?next=${encodeURIComponent(next)}`;
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(back)}` },
    });
    setLoading(false);
    if (error) return setError(t.sendFailed);
    setStep("code");
  }

  // Back from the emailed link: the new session already carries the email proof, so try right away.
  useEffect(() => {
    let cancelled = false;
    registerThisDevice().then((result) => {
      if (cancelled) return;
      if (result === "ok") {
        router.replace(next);
        router.refresh();
      } else if (result === "slots_full") setStep("replace");
      else if (result === "limit_reached") setStep("limit");
    });
    return () => {
      cancelled = true;
    };
  }, [next, router]);

  async function register(replace?: string) {
    const result = await registerThisDevice(replace);
    if (result === "ok") {
      router.replace(next);
      router.refresh();
      return;
    }
    setLoading(false);
    if (result === "slots_full") return setStep("replace");
    if (result === "limit_reached") return setStep("limit");
    if (result === "need_code") {
      setCode("");
      setStep("start");
    }
    setError(t.generic);
  }

  async function onVerify(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await createClient().auth.verifyOtp({ email, token: asciiDigits(code.trim()), type: "email" });
    if (error) {
      setLoading(false);
      return setError(t.invalidCode);
    }
    await register();
  }

  async function onReplace(e: FormEvent) {
    e.preventDefault();
    if (!replaceId) return;
    setLoading(true);
    setError("");
    await register(replaceId);
  }

  async function signOut() {
    // "local": only this browser. The default would sign the owner's other device out too.
    await createClient().auth.signOut({ scope: "local" });
    router.replace("/auth/welcome");
    router.refresh();
  }

  const footer = (
    <p className="mt-8 text-sm text-ink-soft">
      {t.notYou}{" "}
      <button type="button" onClick={signOut} className="font-semibold text-violet-deep hover:underline">
        {t.signOut}
      </button>
    </p>
  );

  if (step === "limit") {
    return (
      <StatusScreen icon={<ShieldIcon width={30} height={30} />} title={t.limitTitle}>
        <p>{fmt(t.limitBody, { limit: formatNumber(DEVICE_REPLACEMENTS, locale) })}</p>
        <p className="mt-4 flex justify-center gap-4 text-sm font-semibold">
          {CONTACT.telegram && (
            <a href={CONTACT_LINKS.telegram(CONTACT.telegram)} target="_blank" rel="noreferrer" className="text-violet-deep hover:underline">
              Telegram
            </a>
          )}
          {CONTACT.email && (
            <a href={CONTACT_LINKS.email(CONTACT.email)} className="text-violet-deep hover:underline">
              {CONTACT.email}
            </a>
          )}
        </p>
        {footer}
      </StatusScreen>
    );
  }

  if (step === "replace") {
    const left = Math.max(0, DEVICE_REPLACEMENTS - replacementsUsed);
    return (
      <StatusScreen icon={<ShieldIcon width={30} height={30} />} title={t.slotsFullTitle}>
        <p>{fmt(t.slotsFullBody, { left: formatNumber(left, locale) })}</p>
        <form onSubmit={onReplace} className="mt-6 flex flex-col gap-3 text-start">
          {error && <Notice tone="error">{error}</Notice>}
          {devices.map((d) => (
            <label key={d.id} className="flex cursor-pointer items-center gap-3 rounded-field bg-white px-4 py-3 shadow-soft">
              <input type="radio" name="replace" value={d.id} checked={replaceId === d.id} onChange={() => setReplaceId(d.id)} className="size-4 accent-ink" />
              <span className="flex flex-col">
                <span className="font-semibold text-ink">{d.label || m.devices.page.unknown}</span>
                <span className="text-xs text-ink-soft">
                  {fmt(m.devices.page.lastSeen, { date: new Date(d.lastSeenAt).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US") })}
                </span>
              </span>
            </label>
          ))}
          <Button type="submit" variant="navy" loading={loading} className="mt-2">
            {t.replace}
          </Button>
        </form>
        {footer}
      </StatusScreen>
    );
  }

  if (step === "code") {
    return (
      <StatusScreen icon={<MailIcon width={30} height={30} />} title={t.title}>
        <p>{fmt(t.sentTo, { email: emailLtr })}</p>
        <form onSubmit={onVerify} noValidate className="mt-6 flex flex-col gap-4 text-start">
          <Field
            label={t.codeLabel}
            ltr
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={t.codePlaceholder}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            error={error}
          />
          <Button type="submit" variant="navy" loading={loading}>
            {t.verify}
          </Button>
          <button type="button" onClick={sendCode} disabled={loading} className="text-sm font-semibold text-violet-deep hover:underline disabled:opacity-55">
            {t.resend}
          </button>
        </form>
        {footer}
      </StatusScreen>
    );
  }

  return (
    <StatusScreen icon={<ShieldIcon width={30} height={30} />} title={t.title}>
      <p>{fmt(t.intro, { slots: formatNumber(DEVICE_SLOTS, locale), email: emailLtr })}</p>
      <div className="mt-6 flex flex-col gap-4 text-start">
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="button" variant="navy" loading={loading} onClick={sendCode}>
          {t.send}
        </Button>
      </div>
      {footer}
    </StatusScreen>
  );
}
