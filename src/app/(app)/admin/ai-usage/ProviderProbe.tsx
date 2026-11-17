"use client";

import { useState } from "react";
import { probeProviderBalance, type ProbeRow } from "@/lib/ai-usage/actions";

/** One button: asks the provider on its likely balance/usage paths and lists what each answered. */
export function ProviderProbe({ fa }: { fa: boolean }) {
  const L = (a: string, b: string) => (fa ? a : b);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ host: string; rows: ProbeRow[] } | string | null>(null);

  async function run() {
    setBusy(true);
    const r = await probeProviderBalance().catch((e: unknown) => ({ ok: false as const, error: e instanceof Error ? e.message : "error" }));
    setRes(r.ok ? { host: r.host, rows: r.rows } : r.error);
    setBusy(false);
  }

  return (
    <div className="mt-3 space-y-2">
      <button type="button" onClick={run} disabled={busy} className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-ink disabled:opacity-50">
        {busy ? L("در حال بررسی…", "Checking…") : L("بررسی API سرویس‌دهنده برای موجودی", "Check the provider's API for a balance")}
      </button>
      {typeof res === "string" && <p className="text-sm text-danger">{res}</p>}
      {res && typeof res === "object" && (
        <div dir="ltr" className="space-y-1.5 rounded-field bg-surface-muted p-3 text-[11px] leading-5">
          <p className="font-semibold">host: {res.host}</p>
          {res.rows.map((r, i) => (
            <div key={i} className={r.status >= 200 && r.status < 300 ? "text-teal-deep" : "text-ink-soft"}>
              <b>{r.status || "ERR"}</b> {r.path}
              {r.status >= 200 && r.status < 300 && <pre className="mt-0.5 whitespace-pre-wrap break-all text-ink">{r.body}</pre>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
