import { BooksStackIcon, CheckCircleIcon, HeadphonesIcon, LockIcon, SettingsIcon, ShoppingBagIcon, TicketIcon, UserIcon } from "@/components/icons";
import type { TicketCategory, TicketStatus } from "@/lib/tickets/types";

const categoryIcons = {
  technical: SettingsIcon, billing: ShoppingBagIcon, courses: BooksStackIcon, account: UserIcon, other: TicketIcon,
};

export function TicketCategoryIcon({ category }: { category: TicketCategory }) {
  const Icon = categoryIcons[category];
  return <span className="kf-ticket-category-icon" data-category={category} aria-hidden="true"><Icon width={21} height={21} /></span>;
}

export function TicketStatusBadge({ status, label }: { status: TicketStatus; label: string }) {
  return <span className="kf-ticket-status" data-status={status}>
    {status === "open" ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg> : status === "answered" ? <CheckCircleIcon width={13} height={13} aria-hidden="true" /> : <LockIcon width={13} height={13} aria-hidden="true" />}
    {label}
  </span>;
}

export function SupportAvatar() {
  return <span className="kf-ticket-support-avatar" aria-hidden="true"><HeadphonesIcon width={27} height={27} /></span>;
}

export function ticketDate(value: string, locale: string, includeTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    month: "short", day: "numeric", ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Tehran",
  }).format(date);
}
