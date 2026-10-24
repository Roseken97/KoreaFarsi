"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Notice } from "@/components/ui/Notice";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { issueLicenceByEmail, renewLicenceCode, resetAccountDevices, setLicenceStatus, type AdminResult } from "../../devices/actions";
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
  licenceStatus: "active" | "revoked" | null;
  library: { productId: string; title: string }[];
  products: { id: string; title: string }[];
  creator: boolean;
  callerIsCreator: boolean;
}) {
  const { m } = useI18n();
  const t = m.usersAdmin.controls;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [holder, setHolder] = useState(defaultHolder);
  const [productId, setProductId] = useState("");

  function errorText(error: string) {
    return error === "forbidden" ? t.errors.forbidden : error === "notCreator" ? t.errors.notCreator : error === "last" ? t.errors.last : error === "self" ? t.errors.self : error === "invalid" || error === "no_account" ? t.errors.invalid : t.errors.generic;
  }

  /** Runs one admin action, shows the outcome, and refreshes the page data. */
  function run(action: () => Promise<ControlResult | AdminResult>, confirmText?: string, success?: (r: { code?: string }) => string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "generic" }) as const);
      if (result.ok) {
        setFeedback({ tone: "success", text: success ? success(result as { code?: string }) : t.ok });
        router.refresh();
      } else {
        setFeedback({ tone: "error", text: errorText(result.error) });
      }
    });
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
          <div className="mt-3 flex gap-2">
            <input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder={t.holderName} maxLength={120} className="min-w-0 flex-1 rounded-field border border-line bg-white px-4 py-2.5 text-sm" dir="auto" />
            <button className={btn} disabled={pending || !holder.trim() || !email} onClick={() => run(() => issueLicenceByEmail(email, holder))}>
              {t.issue}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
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
            <button className={btn} disabled={pending} onClick={() => run(() => renewLicenceCode(userId), t.confirmRenew, (r) => (r.code ? fmt(t.newCode, { code: r.code }) : t.ok))}>
              {t.renew}
            </button>
          </div>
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
