"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { StatusScreen } from "@/components/auth/StatusScreen";
import { ShieldIcon } from "@/components/icons";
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
  const { m } = useI18n();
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
    <p className="mt-4 flex justify-center gap-4 text-sm font-semibold">
      <Link href="/account/help/tickets" className="text-violet-deep hover:underline">{m.devices.page.title.startsWith("ل") ? "تیکت پشتیبانی" : "Support ticket"}</Link>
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
    <StatusScreen icon={<ShieldIcon width={30} height={30} />} title={t.title}>
      <p>{fmt(t.intro, { name: holderName, limit })}</p>
      <form onSubmit={onActivate} noValidate className="mt-6 flex flex-col gap-4 text-start">
        <Field
          label={t.codeLabel}
          ltr
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="KF-XXXX-XXXX-XXXX"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <div className="rounded-field bg-white px-4 py-3 shadow-soft">
          <p className="text-xs text-ink-soft">{t.deviceLabel}</p>
          <p className="font-semibold text-ink">{thisDevice || m.devices.page.unknown}</p>
          <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-ink">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-ink" />
            <span>{t.confirm}</span>
          </label>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" variant="navy" loading={loading}>
          {t.activate}
        </Button>
      </form>
      <p className="mt-4 text-xs text-ink-soft">{t.noCode}</p>
      {support}
      {footer}
    </StatusScreen>
  );
}
