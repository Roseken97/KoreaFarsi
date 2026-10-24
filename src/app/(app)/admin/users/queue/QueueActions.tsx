"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { grantPurchaseRequestAccess } from "@/lib/library/admin-actions";
import { useI18n } from "@/lib/i18n/client";
import { confirmUserEmail, rejectPurchaseRequest } from "../actions";

const btn = "rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50";

export function ApproveRequest({ requestId }: { requestId: string }) {
  const { m } = useI18n();
  const t = m.usersAdmin.queue;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function run(kind: "approve" | "reject") {
    if (!window.confirm(kind === "approve" ? t.confirmApprove : t.confirmReject)) return;
    setError("");
    startTransition(async () => {
      const result = kind === "approve" ? await grantPurchaseRequestAccess(requestId).catch(() => null) : await rejectPurchaseRequest(requestId).catch(() => null);
      if (result?.ok) return router.refresh();
      const code = result && !result.ok ? result.error : "generic";
      setError(code === "forbidden" ? t.errors.forbidden : code === "no_account" ? t.errors.noAccount : t.errors.generic);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button className={`${btn} bg-ink text-white hover:bg-violet-deep`} disabled={pending} onClick={() => run("approve")}>
          {t.approve}
        </button>
        <button className={`${btn} border border-line bg-surface text-ink-soft hover:text-ink`} disabled={pending} onClick={() => run("reject")}>
          {t.reject}
        </button>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ConfirmEmail({ userId }: { userId: string }) {
  const { m } = useI18n();
  const t = m.usersAdmin.queue;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <button
        className={`${btn} border border-line bg-surface text-ink hover:bg-cream-deep`}
        disabled={pending}
        onClick={() => {
          setError(false);
          startTransition(async () => {
            const result = await confirmUserEmail(userId).catch(() => null);
            if (result?.ok) router.refresh();
            else setError(true);
          });
        }}
      >
        {t.confirmEmail}
      </button>
      {error && <span className="text-xs text-danger">{t.errors.generic}</span>}
    </div>
  );
}
