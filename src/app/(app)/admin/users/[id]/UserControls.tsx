"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Notice } from "@/components/ui/Notice";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { describeDevice } from "@/lib/devices/describe";
import { PLATFORM_MODES, type DevicePlatform, type MaxDevices, type PlatformMode } from "@/lib/devices/limits";
import { issueLicenceByEmail, removeLicenceDevice, burnUserLicence, resetAccountDevices, setLicenceMaxDevices, setLicencePlatformMode, setLicenceStatus, type AdminResult } from "../../devices/actions";
import { confirmUserEmail, grantProductAccess, revokeProductAccess, sendPasswordReset, setCreatorAccess, setUserSuspended, type ControlResult } from "../actions";

type Feedback = { tone: "error" | "success"; text: string } | null;

const btn = "rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep disabled:opacity-50";
const danger = "rounded-full border border-danger/40 bg-danger-soft px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:opacity-50";

/** The user-control tools: account (suspend, email, password), licence, and product access. */
export function UserControls({
  userId,
  email,
  defaultHolder,
  banned,
  confirmed,
  protectedAccount,
  licenceStatus,
  maxDevices,
  platformMode,
  devices,
  library,
  products,
  creator,
  callerIsCreator,
}: {
  userId: string;
  email: string;
  defaultHolder: string;
  banned: boolean;
  confirmed: boolean;
  protectedAccount: boolean;
  licenceStatus: "active" | "revoked" | "burned" | null;
  maxDevices: MaxDevices;
  platformMode: PlatformMode;
  devices: { id: string; label: string | null; platform: DevicePlatform | null; lastSeenAt: string }[];
  library: { productId: string; title: string }[];
  products: { id: string; title: string }[];
  creator: boolean;
  callerIsCreator: boolean;
}) {
  const { m, locale } = useI18n();
  const t = m.usersAdmin.controls;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [holder, setHolder] = useState(defaultHolder);
  const [issueMax, setIssueMax] = useState<MaxDevices>(2);
  const [issueMode, setIssueMode] = useState<PlatformMode>("any");
  const [productId, setProductId] = useState("");
  const [manualCode, setManualCode] = useState("");

  function errorText(error: string) {
    return error === "forbidden" ? t.errors.forbidden : error === "notCreator" ? t.errors.notCreator : error === "last" ? t.errors.last : error === "self" ? t.errors.self : error === "invalid" || error === "no_account" ? t.errors.invalid : t.errors.generic;
  }

  /** Runs one admin action, shows the outcome, and refreshes the page data. */
  function run(action: () => Promise<ControlResult | AdminResult>, confirmText?: string, success?: (r: { code?: string; removed?: number }) => string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "generic" }) as const);
      if (result.ok) {
        setFeedback({ tone: "success", text: success ? success(result as { code?: string; removed?: number }) : t.ok });
        router.refresh();
      } else {
        setFeedback({ tone: "error", text: errorText(result.error) });
      }
    });
  }

  /** Would switching to this mode free a device that is registered now? (The database does the freeing; this only decides whether to ask first.) */
  function wouldFree(mode: PlatformMode) {
    if (mode === "mobile" || mode === "desktop") return devices.some((d) => d.platform !== mode);
    if (mode === "split") return (["mobile", "desktop"] as const).some((p) => devices.filter((d) => d.platform === p).length > 1);
    return false;
  }

  const owned = new Set(library.map((l) => l.productId));
  const grantable = products.filter((p) => !owned.has(p.id));

  return (
    <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-soft">
      <h2 className="font-display text-lg font-semibold">{t.title}</h2>
      {feedback && <Notice tone={feedback.tone === "error" ? "error" : undefined}>{feedback.text}</Notice>}
      {banned && <Notice tone="error">{t.suspendedNote}</Notice>}

      <div className="flex flex-wrap gap-2">
        {banned ? (
          <button className={btn} disabled={pending} onClick={() => run(() => setUserSuspended(userId, false))}>
            {t.reactivate}
          </button>
        ) : (
          !protectedAccount && (
            <button className={danger} disabled={pending} onClick={() => run(() => setUserSuspended(userId, true), t.confirmSuspend)}>
              {t.suspend}
            </button>
          )
        )}
        {!confirmed && (
          <button className={btn} disabled={pending} onClick={() => run(() => confirmUserEmail(userId))}>
            {t.confirmEmail}
          </button>
        )}
        <button className={btn} disabled={pending || !email} onClick={() => run(() => sendPasswordReset(userId), undefined, () => t.passwordResetSent)}>
          {t.passwordReset}
        </button>
      </div>

      <div className="border-t border-line pt-4">
        <h3 className="text-sm font-semibold text-ink">{t.licenceTitle}</h3>
        {licenceStatus === null ? (
          <div className="mt-3 flex flex-col gap-2">
            <input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder={t.holderName} maxLength={120} className="min-w-0 rounded-field border border-line bg-white px-4 py-2.5 text-sm" dir="auto" />
            <div className="flex flex-col gap-2 sm:flex-row">
              <select aria-label={t.issueDevices} value={issueMode === "split" ? 2 : issueMax} disabled={issueMode === "split"} onChange={(e) => setIssueMax(Number(e.target.value) === 1 ? 1 : 2)} className="min-w-0 flex-1 rounded-field border border-line bg-white px-3 py-2.5 text-sm">
                <option value={1}>{t.deviceModeOne}</option>
                <option value={2}>{t.deviceModeTwo}</option>
              </select>
              <select aria-label={t.issueMode} value={issueMode} onChange={(e) => setIssueMode(e.target.value as PlatformMode)} className="min-w-0 flex-1 rounded-field border border-line bg-white px-3 py-2.5 text-sm">
                {PLATFORM_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {m.devices.platformMode[mode]}
                  </option>
                ))}
              </select>
            </div>
            <input value={manualCode} onChange={(e) => setManualCode(e.target.value)} placeholder="KF-XXXX-XXXX-XXXX (اختیاری)" dir="ltr" className="min-w-0 rounded-field border border-line bg-white px-4 py-2.5 text-sm" />
            <button className={`${btn} self-start`} disabled={pending || !holder.trim() || !email} onClick={() => run(() => issueLicenceByEmail(email, holder, { maxDevices: issueMax, platformMode: issueMode, code: manualCode }))}>
              {t.issue}
            </button>
          </div>
        ) : licenceStatus === "burned" ? (
          <div className="mt-3 flex flex-col gap-2 rounded-field border border-danger/40 bg-danger-soft p-3">
            <p className="text-sm text-danger">این لایسنس برای همیشه سوخته و کد قبلی دوباره فعال نمی‌شود. صدور کد تازه فقط با اقدام دستی شما انجام می‌شود.</p>
            <input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder={t.holderName} maxLength={120} className="rounded-field border border-line bg-white px-3 py-2 text-sm" />
            <input value={manualCode} onChange={(e) => setManualCode(e.target.value)} placeholder="KF-XXXX-XXXX-XXXX (اختیاری)" dir="ltr" className="rounded-field border border-line bg-white px-3 py-2 text-sm" />
            <button className={`${btn} self-start`} disabled={pending || !holder.trim()} onClick={() => run(() => issueLicenceByEmail(email, holder, { maxDevices, platformMode, code: manualCode }), "برای این حساب کد لایسنس تازه صادر شود؟", (r) => r.code ? `کد جدید: ${r.code}` : t.ok)}>صدور دستی لایسنس جدید</button>
          </div>
        ) : (
          <>
          <div className="mt-3">
            <p className="text-[13px] font-semibold text-ink">{t.deviceModeTitle}</p>
            <div role="radiogroup" aria-label={t.deviceModeTitle} className="mt-2 flex flex-col gap-2 sm:flex-row">
              {([1, 2] as const).map((value) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-3 rounded-field border px-4 py-2.5 text-sm transition ${maxDevices === value ? "border-teal-deep bg-sage-soft text-ink" : "border-line text-ink-soft hover:bg-cream-deep"} ${pending ? "opacity-60" : ""}`}
                >
                  <input
                    type="radio"
                    name="deviceMode"
                    checked={maxDevices === value}
                    disabled={pending}
                    onChange={() =>
                      run(
                        () => setLicenceMaxDevices(userId, value),
                        value === 1 && devices.length > 1 ? t.confirmModeOne : undefined,
                        (r) => (r.removed ? fmt(t.modeSavedFreed, { n: String(r.removed) }) : t.modeSaved),
                      )
                    }
                    className="size-4 accent-ink"
                  />
                  {value === 1 ? t.deviceModeOne : t.deviceModeTwo}
                </label>
              ))}
            </div>
            <p className="mt-2 text-[13px] text-ink-soft">{fmt(t.deviceModeNote, { used: String(devices.length), max: String(maxDevices) })}</p>
          </div>

          <div className="mt-4">
            <p className="text-[13px] font-semibold text-ink">{t.platformTitle}</p>
            <div role="radiogroup" aria-label={t.platformTitle} className="mt-2 grid gap-2 sm:grid-cols-2">
              {PLATFORM_MODES.map((mode) => (
                <label
                  key={mode}
                  className={`flex cursor-pointer items-center gap-3 rounded-field border px-4 py-2.5 text-sm transition ${platformMode === mode ? "border-teal-deep bg-sage-soft text-ink" : "border-line text-ink-soft hover:bg-cream-deep"} ${pending ? "opacity-60" : ""}`}
                >
                  <input
                    type="radio"
                    name="platformMode"
                    checked={platformMode === mode}
                    disabled={pending}
                    onChange={() =>
                      run(
                        () => setLicencePlatformMode(userId, mode),
                        wouldFree(mode) ? t.confirmPlatformFree : undefined,
                        (r) => (r.removed ? fmt(t.platformSavedFreed, { n: String(r.removed) }) : t.platformSaved),
                      )
                    }
                    className="size-4 accent-ink"
                  />
                  {m.devices.platformMode[mode]}
                </label>
              ))}
            </div>
            <p className="mt-2 text-[13px] leading-6 text-ink-soft">{t.platformNote}</p>
          </div>

          <div className="mt-4">
            <p className="text-[13px] font-semibold text-ink">{t.devicesTitle}</p>
            {devices.length === 0 ? (
              <p className="mt-1 text-[13px] text-ink-soft">{t.noDevices}</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {devices.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded-field border border-line px-3 py-2">
                    <span className="min-w-0 text-sm text-ink">
                      <span className="block truncate" dir="auto">
                        {describeDevice(d.label) || m.devices.page.unknown}
                        {d.platform && <span className="ms-2 rounded-full bg-cream-deep px-2 py-0.5 text-[11px] font-semibold text-ink-soft">{m.devices.platform[d.platform]}</span>}
                      </span>
                      <span className="block text-xs text-ink-faint">
                        {t.lastSeen} {new Date(d.lastSeenAt).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US")}
                      </span>
                    </span>
                    <button className="shrink-0 text-xs font-semibold text-danger disabled:opacity-50" disabled={pending} onClick={() => run(() => removeLicenceDevice(userId, d.id), t.confirmRemoveDevice)}>
                      {t.removeDevice}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {licenceStatus === "active" ? (
              <button className={danger} disabled={pending} onClick={() => run(() => setLicenceStatus(userId, "revoked"), t.confirmRevoke)}>
                {t.revoke}
              </button>
            ) : (
              <button className={btn} disabled={pending} onClick={() => run(() => setLicenceStatus(userId, "active"))}>
                {t.restore}
              </button>
            )}
            <button className={btn} disabled={pending} onClick={() => run(() => resetAccountDevices(userId), t.confirmReset)}>
              {t.resetDevice}
            </button>
          </div>

          <div className="mt-4 rounded-field border border-danger/40 p-3">
            <p className="text-[13px] font-semibold text-danger">سوزاندن دائمی لایسنس</p>
            <p className="mt-1 text-[13px] leading-6 text-ink-soft">کد فعلی برای همیشه از کار می‌افتد، دستگاه‌ها خارج می‌شوند و هیچ کد تازه‌ای خودکار صادر نمی‌شود.</p>
            <button className={`${danger} mt-3`} disabled={pending} onClick={() => run(() => burnUserLicence(userId), "این لایسنس برای همیشه بسوزد؟ کد جدید خودکار صادر نمی‌شود.")}>سوزاندن دائمی</button>
          </div>
          </>
        )}
      </div>

      {callerIsCreator && (
        <div className="border-t border-line pt-4">
          <h3 className="text-sm font-semibold text-ink">{t.creatorTitle}</h3>
          <p className="mt-1 text-[13px] leading-6 text-ink-soft">{t.creatorNote}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {creator ? (
              <>
                <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">{t.creatorOn}</span>
                <button className={danger} disabled={pending} onClick={() => run(() => setCreatorAccess(userId, false), t.confirmRevokeCreator)}>
                  {t.revokeCreator}
                </button>
              </>
            ) : (
              <button className={btn} disabled={pending} onClick={() => run(() => setCreatorAccess(userId, true))}>
                {t.grantCreator}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-line pt-4">
        <h3 className="text-sm font-semibold text-ink">{t.accessTitle}</h3>
        {library.length === 0 ? (
          <p className="mt-2 text-[13px] text-ink-soft">{t.noAccess}</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {library.map((l) => (
              <li key={l.productId} className="flex items-center justify-between gap-3 rounded-field border border-line px-3 py-2">
                <span className="min-w-0 truncate text-sm text-ink" dir="auto">
                  {l.title}
                </span>
                <button className="shrink-0 text-xs font-semibold text-danger disabled:opacity-50" disabled={pending} onClick={() => run(() => revokeProductAccess(userId, l.productId), t.confirmRevokeAccess)}>
                  {t.revokeAccess}
                </button>
              </li>
            ))}
          </ul>
        )}
        {grantable.length > 0 && (
          <div className="mt-3 flex gap-2">
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="min-w-0 flex-1 rounded-field border border-line bg-white px-3 py-2.5 text-sm" dir="auto">
              <option value="">{t.pickProduct}</option>
              {grantable.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <button
              className={btn}
              disabled={pending || !productId}
              onClick={() => {
                run(() => grantProductAccess(userId, productId));
                setProductId("");
              }}
            >
              {t.grant}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
