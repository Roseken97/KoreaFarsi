import Link from "next/link";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { CopyButton } from "@/components/ui/CopyButton";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import type { UserDetail } from "@/lib/users/admin";
import { StatusBadge, formatDate } from "../StatusBadge";
import { formatBirthDate } from "@/lib/profile/contact";
import { OnlineDot } from "@/components/admin/OnlineDot";
import { SendTicketForm } from "./SendTicketForm";
import { UserControls } from "./UserControls";
import { AdminRoleControl } from "./AdminRoleControl";
import type { AdminRole } from "@/lib/admin";
import { AiCreditAdmin } from "./AiCreditAdmin";

export async function UserDetailView({ detail, id, products, protectedAccount, callerIsCreator, callerRole, targetRole }: { detail: UserDetail; id: string; products: { id: string; title: string }[]; protectedAccount: boolean; callerIsCreator: boolean; callerRole: AdminRole | null; targetRole: AdminRole | null }) {
  const { m, locale } = await getMessages();
  const t = m.usersAdmin;
  const { row, licence, counters, tickets, events, licenceHistory } = detail;
  const d = t.detail;
  const n = (v: number) => formatNumber(v, locale);
  const counterItems = [
    [d.counters.lessons, counters.lessons],
    [d.counters.plannerDone, counters.plannerDone],
    [d.counters.bookmarks, counters.bookmarks],
    [d.counters.reviews, counters.reviews],
    [d.counters.products, counters.products],
  ] as const;

  return (
    <div className="animate-fade-up max-w-3xl">
      <SubPageHeader title={row.name || t.noName} backHref="/admin/users" backLabel={d.back} />
      <div className="-mt-3 mb-4 flex flex-wrap gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${row.licence ? "bg-success-soft text-success" : "bg-cream-deep text-ink-soft"}`}>
          {row.licence ? t.tags.licensed : t.tags.regular}
        </span>
        {row.isNew && <span className="rounded-full bg-clay-soft px-2.5 py-1 text-[11px] font-semibold text-clay-deep">{t.tags.new}</span>}
        {row.online ? (
          <span className="flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-1 text-[11px] font-semibold text-[#15803d]">
            <OnlineDot online size={8} label={locale === "en" ? "Online" : "آنلاین"} />
            {locale === "en" ? "Online now" : "آنلاین"}
          </span>
        ) : (
          row.lastSeenAt && (
            <span className="rounded-full bg-cream-deep px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
              {locale === "en" ? "Last seen " : "آخرین حضور: "}
              {formatDate(row.lastSeenAt, locale)}
            </span>
          )
        )}
      </div>

      <section className="rounded-card bg-surface p-5 shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink-faint">{d.account}</p>
            <p className="truncate text-sm font-medium text-ink" dir="ltr">
              {row.email}
            </p>
          </div>
          <StatusBadge status={row.status} label={t.status[row.status]} />
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
          <div>
            <dt className="text-ink-faint">{locale === "en" ? "Phone" : "شماره تماس"}</dt>
            <dd dir="ltr" className="text-start text-ink">
              {row.phone ? <a href={`tel:${row.phone}`} className="underline">{row.phone}</a> : <span className="text-ink-faint">—</span>}
            </dd>
          </div>
          <div>
            <dt className="text-ink-faint">{locale === "en" ? "Birth date" : "تاریخ تولد"}</dt>
            <dd className="text-ink">{row.birthDate ? formatBirthDate(row.birthDate, locale !== "en") : <span className="text-ink-faint">—</span>}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">{t.joined}</dt>
            <dd className="text-ink">{formatDate(row.createdAt, locale)}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">{d.lastSignIn}</dt>
            <dd className="text-ink">{formatDate(row.lastSignInAt, locale) ?? t.never}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">{d.email}</dt>
            <dd className="text-ink">{row.confirmed ? "✓" : d.emailUnconfirmed}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">{d.lastActivity}</dt>
            <dd className="text-ink">{formatDate(row.lastActivityAt, locale) ?? t.never}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">{d.lessonsDone}</dt>
            <dd className="text-ink">{n(row.lessonsDone)}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">{d.pendingRequests}</dt>
            <dd className="text-ink">{n(row.pendingRequests)}</dd>
          </div>
        </dl>
        {row.pendingRequests > 0 && (
          <Link href="/admin/orders" className="mt-3 inline-block text-sm font-semibold text-teal-deep">
            {d.goOrders} →
          </Link>
        )}
      </section>

      <AiCreditAdmin userId={id} />

      <section className="mt-4 rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">{d.licence}</h2>
        {licence ? (
          <dl className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
            <div className="col-span-2">
              <dt className="text-ink-faint">{d.code}</dt>
              <dd className="flex items-center justify-between gap-3">
                <span className="font-mono text-base font-semibold text-ink" dir="ltr">
                  {licence.code}
                </span>
                <CopyButton value={licence.code} label={m.common.copyText} copiedLabel={m.common.copiedText} />
              </dd>
            </div>
            <div>
              <dt className="text-ink-faint">{d.holder}</dt>
              <dd className="text-ink" dir="auto">
                {licence.holderName}
              </dd>
            </div>
            <div>
              <dt className="text-ink-faint">{t.status[licence.status === "active" ? "active" : "revoked"]}</dt>
              <dd className="text-ink">{formatDate(licence.issuedAt, locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">{d.maxDevices}</dt>
              <dd className="text-ink">{licence.maxDevices === 1 ? m.devices.limit.one : m.devices.limit.two}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">{d.platform}</dt>
              <dd className="text-ink">{m.devices.platformMode[licence.platformMode]}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">{d.activated}</dt>
              <dd className="text-ink">{formatDate(licence.activatedAt, locale) ?? d.notActivated}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">{d.noLicence}</p>
        )}
        {licenceHistory.length > 0 && (
          <div className="mt-4 border-t border-line pt-3">
            <p className="text-[13px] font-semibold text-ink">{d.history}</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {licenceHistory.map((h) => (
                <li key={h.code} className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-soft">
                  <span className="font-mono line-through" dir="ltr">
                    {h.code}
                  </span>
                  <span>{fmt(d.burnedOn, { date: formatDate(h.replacedAt, locale) ?? "—" })}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Link href={`/admin/devices${row.email ? `?q=${encodeURIComponent(row.email)}` : ""}`} className="mt-3 inline-block text-sm font-semibold text-teal-deep">
          {d.goLicences} →
        </Link>
      </section>

      <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
        {counterItems.map(([label, value]) => (
          <div key={label} className="rounded-card bg-surface p-3 text-center shadow-soft">
            <p className="font-display text-xl font-semibold">{n(value)}</p>
            <p className="mt-0.5 text-[11px] leading-4 text-ink-soft">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <UserControls
          userId={id}
          email={row.email}
          defaultHolder={row.name ?? ""}
          banned={detail.banned}
          confirmed={row.confirmed}
          protectedAccount={protectedAccount}
          licenceStatus={licence?.status ?? null}
          maxDevices={licence?.maxDevices ?? 2}
          platformMode={licence?.platformMode ?? "any"}
          devices={detail.devices}
          library={detail.library}
          products={products}
          creator={detail.creator}
          callerIsCreator={callerIsCreator}
        />
        <AdminRoleControl userId={id} currentRole={targetRole} canManage={callerRole === "superadmin"} fa={locale !== "en"} />
      </div>

      <div className="mt-6">
        <SendTicketForm userId={id} />
      </div>

      <section className="mt-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">{d.activity}</h2>
            <p className="mt-0.5 text-[13px] text-ink-soft">{d.activityHint}</p>
          </div>
          <a href={`/admin/users/${id}/export`} className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep">
            {t.export}
          </a>
        </div>
        {events.length === 0 ? (
          <p className="mt-4 rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{d.noActivity}</p>
        ) : (
          <ol className="mt-4 flex flex-col gap-2">
            {events.map((e, i) => (
              <li key={i} className="rounded-field border border-line bg-surface px-4 py-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold text-ink">{t.events[e.kind]}</span>
                  <span className="shrink-0 text-[11px] text-ink-faint">{formatDate(e.at, locale)}</span>
                </div>
                {e.detail && (
                  <p className="mt-0.5 text-[13px] break-words text-ink-soft" dir="auto">
                    {e.detail}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold">{d.tickets}</h2>
        {tickets.length === 0 ? (
          <p className="mt-3 rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{d.noTickets}</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {tickets.map((tk) => (
              <li key={tk.id}>
                <Link href={`/admin/tickets/${tk.id}`} className="flex items-center justify-between gap-3 rounded-field border border-line bg-surface px-4 py-3 text-sm transition hover:bg-cream-deep">
                  <span className="min-w-0 truncate font-medium text-ink" dir="auto">
                    {tk.subject}
                  </span>
                  <span className="shrink-0 text-xs text-ink-soft">{d.ticketStatus[tk.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
