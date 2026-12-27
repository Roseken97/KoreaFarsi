import type { UserStatus } from "@/lib/users/admin";

const STYLE: Record<UserStatus, string> = {
  suspended: "bg-danger text-white",
  unconfirmed: "bg-gold-soft text-gold-deep",
  awaiting: "bg-clay-soft text-clay-deep",
  active: "bg-success-soft text-success",
  revoked: "bg-danger-soft text-danger",
  burned: "bg-danger-soft text-danger",
  none: "bg-cream-deep text-ink-soft",
};

export function StatusBadge({ status, label }: { status: UserStatus; label: string }) {
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${STYLE[status]}`}>{label}</span>;
}

export function formatDate(iso: string | null | undefined, locale: string) {
  if (!iso) return null;
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}
