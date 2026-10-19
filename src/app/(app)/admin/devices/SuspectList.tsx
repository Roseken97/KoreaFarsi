"use client";

import { useState, useTransition } from "react";
import { Notice } from "@/components/ui/Notice";
import type { SuspectAccount } from "@/lib/devices/report";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { resetAccountDevices } from "./actions";

export function SuspectList({ accounts }: { accounts: SuspectAccount[] }) {
  const { m } = useI18n();
  if (accounts.length === 0) {
    return <p className="rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{m.devices.admin.empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {accounts.map((a) => (
        <SuspectRow key={a.userId} account={a} />
      ))}
    </ul>
  );
}

function SuspectRow({ account: a }: { account: SuspectAccount }) {
  const { m, locale } = useI18n();
  const t = m.devices.admin;
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const n = (v: number) => formatNumber(v, locale);

  function reset() {
    if (!window.confirm(t.resetConfirm)) return;
    setNotice(null);
    startTransition(async () => {
      const result = await resetAccountDevices(a.userId).catch(() => ({ ok: false, error: "generic" }) as const);
      setNotice(result.ok ? { tone: "success", text: t.resetDone } : { tone: "error", text: result.error === "forbidden" ? t.forbidden : t.generic });
    });
  }

  const stats = [
    { label: t.seats, value: n(a.seats) },
    { label: t.newDevices, value: n(a.newDevices) },
    { label: t.switches, value: n(a.switches) },
    { label: t.kicked, value: n(a.kicked) },
    { label: t.wrongCodes, value: n(a.wrongCodes) },
  ];

  return (
    <li className="rounded-card bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink" dir="ltr">
            {a.email || a.userId}
          </p>
          <p className="mt-0.5 text-xs text-ink-soft">
            {t.lastActive}: {new Date(a.lastActive).toLocaleString(locale === "fa" ? "fa-IR" : "en-US")}
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          disabled={pending}
          className="shrink-0 rounded-full border border-line px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep disabled:opacity-55"
        >
          {t.reset}
        </button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {a.reasons.map((r) => (
          <li key={r} className="rounded-full bg-blush-soft px-3 py-1 text-xs font-semibold text-ink">
            {t.reasons[r]}
          </li>
        ))}
      </ul>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-field bg-cream-deep/60 px-3 py-2">
            <dt className="text-xs text-ink-soft">{s.label}</dt>
            <dd className="font-display text-lg font-semibold text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>
      {a.ips.length > 0 && (
        <p className="mt-3 text-xs text-ink-faint" dir="ltr">
          {t.ips}: {a.ips.join(", ")}
        </p>
      )}
      {notice && (
        <div className="mt-3">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
    </li>
  );
}
