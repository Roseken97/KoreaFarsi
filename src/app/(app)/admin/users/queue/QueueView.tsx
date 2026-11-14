import Link from "next/link";
import { formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import type { ApprovalQueue } from "@/lib/users/admin";
import { StatusBadge, formatDate } from "../StatusBadge";
import { ApproveRequest, ConfirmEmail } from "./QueueActions";
import { formatPrice } from "@/lib/bookstore/format";

export async function QueueView({ queue }: { queue: ApprovalQueue }) {
  const { m, locale } = await getMessages();
  const t = m.usersAdmin;
  const q = t.queue;

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-3xl font-semibold">{q.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{q.subtitle}</p>

      <h2 className="mt-8 mb-3 font-display text-xl font-semibold">
        {q.awaitingTitle} <span className="text-base text-ink-faint">({formatNumber(queue.awaiting.length, locale)})</span>
      </h2>
      {queue.awaiting.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{q.emptyAwaiting}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {queue.awaiting.map(({ user, requests }) => (
            <li key={user.id} className="rounded-card bg-surface p-4 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/admin/users/${user.id}`} className="min-w-0">
                  <p className="truncate font-semibold text-ink" dir="auto">
                    {user.name || t.noName}
                  </p>
                  <p className="truncate text-[13px] text-ink-soft" dir="ltr">
                    {user.email}
                  </p>
                </Link>
                <StatusBadge status={user.status} label={t.status[user.status]} />
              </div>
              <ul className="mt-3 flex flex-col gap-3">
                {requests.map((r) => (
                  <li key={r.id} className="rounded-field border border-line p-3">
                    <p className="text-sm font-medium text-ink" dir="auto">
                      {r.items}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-faint">
                      {q.total}: {formatPrice(r.total, locale, m)} · {formatDate(r.createdAt, locale)} · {t.requestStatus[r.status as keyof typeof t.requestStatus] ?? r.status}
                    </p>
                    <div className="mt-3">
                      <ApproveRequest requestId={r.id} />
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 mb-3 font-display text-xl font-semibold">
        {q.unconfirmedTitle} <span className="text-base text-ink-faint">({formatNumber(queue.unconfirmed.length, locale)})</span>
      </h2>
      {queue.unconfirmed.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{q.emptyUnconfirmed}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {queue.unconfirmed.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface p-4 shadow-soft">
              <Link href={`/admin/users/${u.id}`} className="min-w-0">
                <p className="truncate font-semibold text-ink" dir="auto">
                  {u.name || t.noName}
                </p>
                <p className="truncate text-[13px] text-ink-soft" dir="ltr">
                  {u.email}
                </p>
                <p className="text-xs text-ink-faint">
                  {t.joined}: {formatDate(u.createdAt, locale)}
                </p>
              </Link>
              <ConfirmEmail userId={u.id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
