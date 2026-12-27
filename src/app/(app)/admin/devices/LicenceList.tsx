"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { describeDevice } from "@/lib/devices/describe";
import { PLATFORM_MODES, licenceLimitText, type MaxDevices, type PlatformMode } from "@/lib/devices/limits";
import { useI18n } from "@/lib/i18n/client";
import type { AdminLicence } from "@/lib/licences/server";
import { burnUserLicence, issueLicenceByEmail, resetAccountDevices, setLicenceStatus, type AdminResult } from "./actions";

type Feedback = { tone: "error" | "success"; text: string } | null;

/** Issue a licence by hand, plus the licence list with the support actions. */
export function LicenceList({ licences, query }: { licences: AdminLicence[]; query: string }) {
  const { m } = useI18n();
  const t = m.devices.admin;
  return (
    <div className="flex flex-col gap-4">
      <IssueForm />
      <form method="get" className="flex gap-2">
        <input
          name="q"
          defaultValue={query}
          placeholder={t.searchPlaceholder}
          className="min-w-0 flex-1 rounded-field border border-line bg-white px-4 py-2.5 text-sm"
        />
        <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep">
          {t.search}
        </button>
      </form>
      {licences.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{t.noLicences}</p>
      ) : (
        <ul className="flex flex-col gap-4 xl:grid xl:grid-cols-2">
          {licences.map((l) => (
            <LicenceRow key={l.id} licence={l} />
          ))}
        </ul>
      )}
    </div>
  );
}

function useAdminAction() {
  const { m } = useI18n();
  const t = m.devices.admin;
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>(null);
  function run(action: () => Promise<AdminResult>, success: (result: Extract<AdminResult, { ok: true }>) => string) {
    setFeedback(null);
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "generic" }) as const);
      if (result.ok) setFeedback({ tone: "success", text: success(result) });
      else setFeedback({ tone: "error", text: result.error === "forbidden" ? t.forbidden : result.error === "no_account" ? t.noAccount : t.generic });
    });
  }
  return { pending, feedback, run };
}

function IssueForm() {
  const { m } = useI18n();
  const t = m.devices.admin;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [max, setMax] = useState<MaxDevices>(2);
  const [mode, setMode] = useState<PlatformMode>("any");
  const { pending, feedback, run } = useAdminAction();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !name.trim()) return;
    run(
      () => issueLicenceByEmail(email, name, { maxDevices: max, platformMode: mode, code: manualCode }),
      (r) => `${t.issued}: ${r.code}`,
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-soft">
      <p className="font-semibold text-ink">{t.issueTitle}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t.email} type="email" ltr value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label={t.holder} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="کد دلخواه (اختیاری، KF-XXXX-XXXX-XXXX)" ltr value={manualCode} onChange={(e) => setManualCode(e.target.value)} />
        <select aria-label={m.usersAdmin.controls.issueDevices} value={mode === "split" ? 2 : max} disabled={mode === "split"} onChange={(e) => setMax(Number(e.target.value) === 1 ? 1 : 2)} className="rounded-field border border-line bg-white px-3 py-2.5 text-sm">
          <option value={1}>{m.usersAdmin.controls.deviceModeOne}</option>
          <option value={2}>{m.usersAdmin.controls.deviceModeTwo}</option>
        </select>
        <select aria-label={m.usersAdmin.controls.issueMode} value={mode} onChange={(e) => setMode(e.target.value as PlatformMode)} className="rounded-field border border-line bg-white px-3 py-2.5 text-sm">
          {PLATFORM_MODES.map((value) => (
            <option key={value} value={value}>
              {m.devices.platformMode[value]}
            </option>
          ))}
        </select>
      </div>
      {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}
      <Button type="submit" variant="navy" loading={pending} className="self-start">
        {t.issue}
      </Button>
    </form>
  );
}

function LicenceRow({ licence: l }: { licence: AdminLicence }) {
  const { m, locale } = useI18n();
  const t = m.devices.admin;
  const { pending, feedback, run } = useAdminAction();
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US");
  const active = l.status === "active";
  const button =
    "rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-cream-deep disabled:opacity-55";

  return (
    <li className="rounded-card bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink">{l.holder_name}</p>
          <p className="truncate text-xs text-ink-soft" dir="ltr">
            {l.email || l.user_id}
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-sage-soft text-teal-deep" : "bg-danger-soft text-danger"}`}>
          {m.devices.page.statusLabel[l.status]}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <p className="font-mono text-sm font-semibold tracking-wide text-ink" dir="ltr">
          {l.code}
        </p>
        <CopyButton value={l.code} label={m.common.copyText} copiedLabel={m.common.copiedText} />
      </div>
      <p className="mt-1 text-xs text-ink-soft">
        {t.issuedOn} {date(l.issued_at)} · {licenceLimitText(m, l.max_devices, l.platform_mode)} ·{" "}
        {l.devices.length > 0
          ? `${t.activeOn} ${l.devices.map((d) => `${describeDevice(d.label) || m.devices.page.unknown}${d.platform ? ` [${m.devices.platform[d.platform]}]` : ""} (${date(d.lastSeenAt)})`).join("، ")}`
          : t.notActivated}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {l.devices.length > 0 && (
          <button
            type="button"
            disabled={pending}
            className={button}
            onClick={() => window.confirm(t.resetConfirm) && run(() => resetAccountDevices(l.user_id), () => t.resetDone)}
          >
            {t.reset}
          </button>
        )}
        <Link href={`/admin/users/${l.user_id}`} className={button}>
          {t.manage}
        </Link>
        {l.status !== "burned" && <button
          type="button"
          disabled={pending}
          className={button}
          onClick={() =>
            window.confirm(active ? t.revokeConfirm : t.restoreConfirm) &&
            run(() => setLicenceStatus(l.user_id, active ? "revoked" : "active"), () => (active ? t.revoked : t.restored))
          }
        >
          {active ? t.revoke : t.restore}
        </button>}
        {l.status !== "burned" && (
          <button type="button" disabled={pending} className={button}
            onClick={() => window.confirm("این کد برای همیشه بسوزد و هیچ کد تازه‌ای خودکار صادر نشود؟") && run(() => burnUserLicence(l.user_id), () => "لایسنس برای همیشه سوخت.")}>
            سوزاندن دائمی
          </button>
        )}
      </div>
      {feedback && (
        <div className="mt-3">
          <Notice tone={feedback.tone}>{feedback.text}</Notice>
        </div>
      )}
    </li>
  );
}
