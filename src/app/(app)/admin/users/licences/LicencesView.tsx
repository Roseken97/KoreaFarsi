"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import { Notice } from "@/components/ui/Notice";
import { PLATFORM_MODES, type MaxDevices, type PlatformMode } from "@/lib/devices/limits";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { LicenceControlRow } from "@/lib/users/admin";
import { setLicenceMaxDevices, setLicenceMaxDevicesBulk, setLicencePlatformMode, setLicencePlatformModeBulk, setLicenceStatusBulk, type AdminResult, type LicenceScope } from "../../devices/actions";

type Feedback = { tone: "error" | "success"; text: string } | null;
type StatusFilter = "all" | "active" | "revoked" | "burned";
type ModeFilter = "all" | "1" | "2";

const btn = "rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep disabled:opacity-50";
const danger = "rounded-full border border-danger/40 bg-danger-soft px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:opacity-50";
const select = "min-w-0 rounded-field border border-line bg-white px-3 py-2.5 text-sm";

export function LicencesView({ licences }: { licences: LicenceControlRow[] }) {
  const { m, locale } = useI18n();
  const t = m.usersAdmin.licences;
  const c = m.usersAdmin.controls;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [mode, setMode] = useState<ModeFilter>("all");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [scope, setScope] = useState<"selected" | "all">("selected");
  const n = (v: number) => formatNumber(v, locale);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return licences.filter(
      (l) =>
        (status === "all" || l.status === status) &&
        (mode === "all" || String(l.maxDevices) === mode) &&
        (!q || l.holder.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)),
    );
  }, [licences, query, status, mode]);

  const stats = [
    [t.stats.total, licences.length],
    [t.stats.one, licences.filter((l) => l.maxDevices === 1).length],
    [t.stats.two, licences.filter((l) => l.maxDevices === 2).length],
    [t.stats.revoked, licences.filter((l) => l.status === "revoked").length],
  ] as const;

  const allVisiblePicked = visible.length > 0 && visible.every((l) => picked.has(l.userId));
  const targetCount = scope === "all" ? licences.length : picked.size;

  function toggle(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleVisible() {
    setPicked((prev) => {
      const next = new Set(prev);
      for (const l of visible) {
        if (allVisiblePicked) next.delete(l.userId);
        else next.add(l.userId);
      }
      return next;
    });
  }

  function errorText(error: string) {
    return error === "forbidden" ? c.errors.forbidden : error === "invalid" ? c.errors.invalid : c.errors.generic;
  }

  function run(action: () => Promise<AdminResult>, confirmText: string | null, success: (r: Extract<AdminResult, { ok: true }>) => string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "generic" }) as const);
      if (result.ok) {
        setFeedback({ tone: "success", text: success(result) });
        router.refresh();
      } else {
        setFeedback({ tone: "error", text: errorText(result.error) });
      }
    });
  }

  const bulkScope = (): LicenceScope => (scope === "all" ? "all" : [...picked]);

  function bulkMode(max: MaxDevices) {
    if (targetCount === 0) return setFeedback({ tone: "error", text: t.nothingSelected });
    run(
      () => setLicenceMaxDevicesBulk(bulkScope(), max),
      fmt(max === 1 ? t.confirmOne : t.confirmTwo, { n: n(targetCount) }),
      (r) => (r.removed ? fmt(t.doneModeFreed, { n: n(r.count ?? 0), freed: n(r.removed) }) : fmt(t.doneMode, { n: n(r.count ?? 0) })),
    );
  }

  function bulkPlatform(next: PlatformMode) {
    if (targetCount === 0) return setFeedback({ tone: "error", text: t.nothingSelected });
    run(
      () => setLicencePlatformModeBulk(bulkScope(), next),
      fmt(t.confirmPlatform, { n: n(targetCount), mode: m.devices.platformMode[next] }),
      (r) => (r.removed ? fmt(t.donePlatformFreed, { n: n(r.count ?? 0), freed: n(r.removed) }) : fmt(t.donePlatform, { n: n(r.count ?? 0) })),
    );
  }

  function bulkStatus(next: "active" | "revoked") {
    if (targetCount === 0) return setFeedback({ tone: "error", text: t.nothingSelected });
    if (next === "revoked" && scope === "all" && !window.confirm(t.confirmRevokeAll)) return;
    run(() => setLicenceStatusBulk(bulkScope(), next), fmt(next === "revoked" ? t.confirmRevoke : t.confirmRestore, { n: n(targetCount) }), (r) => fmt(t.doneStatus, { n: n(r.count ?? 0) }));
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">{t.title}</h1>
        <p className="mt-1 text-sm leading-6 text-ink-soft">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-card bg-surface p-3 text-center shadow-soft">
            <p className="font-display text-xl font-semibold">{n(value)}</p>
            <p className="mt-0.5 text-[11px] leading-4 text-ink-soft">{label}</p>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">{t.bulkTitle}</h2>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-[13px] font-semibold text-ink">{t.scopeLabel}</legend>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="radio" name="scope" checked={scope === "selected"} onChange={() => setScope("selected")} className="size-4 accent-ink" />
            {fmt(t.scopeSelected, { n: n(picked.size) })}
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="radio" name="scope" checked={scope === "all"} onChange={() => setScope("all")} className="size-4 accent-ink" />
            {fmt(t.scopeAll, { n: n(licences.length) })}
          </label>
        </fieldset>

        <div>
          <p className="text-[13px] font-semibold text-ink">{t.modeLabel}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className={btn} disabled={pending} onClick={() => bulkMode(1)}>
              {t.setOne}
            </button>
            <button className={btn} disabled={pending} onClick={() => bulkMode(2)}>
              {t.setTwo}
            </button>
          </div>
        </div>

        <div>
          <p className="text-[13px] font-semibold text-ink">{t.platformLabel}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PLATFORM_MODES.map((mode) => (
              <button key={mode} className={btn} disabled={pending} onClick={() => bulkPlatform(mode)}>
                {m.devices.platformMode[mode]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[13px] font-semibold text-ink">{t.statusLabel}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className={btn} disabled={pending} onClick={() => bulkStatus("active")}>
              {t.activate}
            </button>
            <button className={danger} disabled={pending} onClick={() => bulkStatus("revoked")}>
              {t.deactivate}
            </button>
          </div>
        </div>

        {feedback && <Notice tone={feedback.tone === "error" ? "error" : undefined}>{feedback.text}</Notice>}
      </section>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className={`${select} flex-1`} dir="auto" />
        <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className={select}>
          {(["all", "active", "revoked", "burned"] as const).map((key) => (
            <option key={key} value={key}>
              {t.filterStatus[key]}
            </option>
          ))}
        </select>
        <select value={mode} onChange={(e) => setMode(e.target.value as ModeFilter)} className={select}>
          <option value="all">{t.filterMode.all}</option>
          <option value="1">{t.filterMode.one}</option>
          <option value="2">{t.filterMode.two}</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={allVisiblePicked} onChange={toggleVisible} className="size-4 accent-ink" />
            {t.selectVisible} ({n(visible.length)})
            {picked.size > 0 && <span className="text-ink-soft">· {fmt(t.selectedCount, { n: n(picked.size) })}</span>}
          </label>
          <ul className="flex flex-col gap-3 xl:grid xl:grid-cols-2">
            {visible.map((l) => (
              <li key={l.userId} className={`rounded-card bg-surface p-4 shadow-soft ${picked.has(l.userId) ? "ring-2 ring-teal-deep/40" : ""}`}>
                <div className="flex items-start gap-3">
                  <input type="checkbox" checked={picked.has(l.userId)} onChange={() => toggle(l.userId)} aria-label={l.holder} className="mt-1 size-4 shrink-0 accent-ink" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink" dir="auto">
                          {l.holder}
                        </p>
                        <p className="truncate text-xs text-ink-soft" dir="ltr">
                          {l.email || l.userId}
                        </p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${l.status === "active" ? "bg-sage-soft text-teal-deep" : "bg-danger-soft text-danger"}`}>
                        {m.devices.page.statusLabel[l.status]}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold tracking-wide text-ink" dir="ltr">
                        {l.code}
                      </span>
                      <CopyButton value={l.code} label={m.common.copyText} copiedLabel={m.common.copiedText} />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                      {([1, 2] as const).map((value) => (
                        <label key={value} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                          <input
                            type="radio"
                            name={`mode-${l.userId}`}
                            checked={l.maxDevices === value}
                            disabled={pending}
                            onChange={() =>
                              run(
                                () => setLicenceMaxDevices(l.userId, value),
                                value === 1 && l.devices > 1 ? c.confirmModeOne : null,
                                (r) => (r.removed ? fmt(c.modeSavedFreed, { n: n(r.removed) }) : c.modeSaved),
                              )
                            }
                            className="size-4 accent-ink"
                          />
                          {value === 1 ? c.deviceModeOne : c.deviceModeTwo}
                        </label>
                      ))}
                      <select
                        aria-label={t.platformLabel}
                        value={l.platformMode}
                        disabled={pending}
                        onChange={(e) => {
                          const next = e.target.value as PlatformMode;
                          run(() => setLicencePlatformMode(l.userId, next), null, (r) => (r.removed ? fmt(c.platformSavedFreed, { n: n(r.removed) }) : c.platformSaved));
                        }}
                        className="rounded-field border border-line bg-white px-2 py-1 text-xs"
                      >
                        {PLATFORM_MODES.map((mode) => (
                          <option key={mode} value={mode}>
                            {m.devices.platformMode[mode]}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-ink-soft">{fmt(t.devicesUsed, { used: n(l.devices), max: n(l.maxDevices) })}</span>
                      <Link href={`/admin/users/${l.userId}`} className="text-xs font-semibold text-teal-deep">
                        {t.openUser} →
                      </Link>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
