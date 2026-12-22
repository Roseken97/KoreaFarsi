"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { reviewManualMiniPlanRequest } from "@/lib/chat-agent/credit-actions";

type Request = { id: string; user_id: string; plan_name: string; price_toman: number; created_at: string; status: string };
const num = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
export function ManualPlanRequests({ requests }: { requests: Request[] }) {
  const router = useRouter(); const [busy, setBusy] = useState(""); const [message, setMessage] = useState("");
  async function review(row: Request, decision: "approve" | "reject") {
    setBusy(`${row.id}:${decision}`); setMessage("");
    const result = await reviewManualMiniPlanRequest(row.id, decision);
    setMessage(result.ok ? (decision === "approve" ? "پرداخت تأیید شد و پلن کاربر فعال شد." : "درخواست رد شد.") : `عملیات انجام نشد: ${result.error}`);
    setBusy(""); if (result.ok) router.refresh();
  }
  return <section className="rounded-2xl border border-line bg-surface p-4 shadow-soft"><h2 className="font-bold">درخواست‌های پرداخت دستی</h2><p className="mt-1 text-xs leading-5 text-ink-soft">رسید را از پشتیبانی بررسی کن؛ فقط بعد از اطمینان از پرداخت، تأیید را بزن. پلن پس از تأیید خودکار فعال می‌شود.</p>
    <div className="mt-3 space-y-2">{requests.map((r) => <article key={r.id} className="rounded-xl border border-line p-3"><p className="font-semibold">{r.plan_name} · {num(Number(r.price_toman))} تومان</p><p className="mt-1 break-all text-xs text-ink-soft">شناسه کاربر: {r.user_id}</p><p className="text-xs text-ink-soft">{new Date(r.created_at).toLocaleString("fa-IR")}</p><div className="mt-3 flex gap-2"><button type="button" disabled={Boolean(busy)} onClick={() => void review(r,"approve")} className="rounded-full bg-teal px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy === `${r.id}:approve` ? "در حال تأیید…" : "پرداخت تأیید شد"}</button><button type="button" disabled={Boolean(busy)} onClick={() => void review(r,"reject")} className="rounded-full border border-line px-4 py-2 text-xs disabled:opacity-50">{busy === `${r.id}:reject` ? "در حال رد…" : "رد درخواست"}</button></div></article>)}{!requests.length && <p className="py-2 text-sm text-ink-soft">درخواست پرداخت دستیِ در انتظار بررسی وجود ندارد.</p>}</div>{message && <p role="status" className="mt-3 text-sm text-ink-soft">{message}</p>}
  </section>;
}
