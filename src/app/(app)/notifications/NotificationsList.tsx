"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, type MouseEvent } from "react";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/notifications/actions";
import type { AppNotification } from "@/lib/notifications/types";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

export function NotificationsList({ notifications, locale }: { notifications: AppNotification[]; locale: Locale }) {
  const { m } = useI18n();
  const t = m.notifications;
  const [items, setItems] = useState(notifications);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const hasUnread = items.some((n) => !n.is_read);
  const unreadCount = items.filter((n) => !n.is_read).length;
  const visible = filter === "unread" ? items.filter((n) => !n.is_read) : items;

  async function markAll() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await markAllNotificationsRead();
  }

  return (
    <div className="flex flex-col gap-3">
      <section className="relative flex min-h-36 items-center overflow-hidden rounded-[24px] border border-violet/15 bg-gradient-to-br from-[#f1e9ff] to-[#fff7fc] p-4 shadow-soft">
        <div className="relative z-10 min-w-0 flex-1">
          <p className="text-[10px] font-semibold text-violet">{locale === "fa" ? "خبرهای تو" : "Your updates"}</p>
          <h2 className="mt-1 text-[16px] font-bold text-ink">{locale === "fa" ? "هیچ خبری رو از دست نده" : "Never miss an update"}</h2>
          <p className="mt-1 text-[11px] leading-5 text-ink-soft">{locale === "fa" ? "خریدها، پاسخ‌های پشتیبانی و خبرهای حساب، همه همین‌جا." : "Purchases, support replies and account updates, right here."}</p>
          {unreadCount > 0 && <span className="mt-2 inline-flex rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-violet shadow-soft">{new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(unreadCount)} {locale === "fa" ? "خوانده‌نشده" : "unread"}</span>}
        </div>
        <Image src="/notifications/approved-bell.svg" alt="" width={135} height={105} className="-ms-1 w-[125px] shrink-0" />
      </section>
      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-full border border-line bg-violet/5 p-1 text-[11px] font-semibold">
          <button type="button" onClick={() => setFilter("all")} aria-pressed={filter === "all"} className={`rounded-full px-3 py-1.5 ${filter === "all" ? "bg-white text-violet shadow-soft" : "text-ink-soft"}`}>{locale === "fa" ? "همه" : "All"}</button>
          <button type="button" onClick={() => setFilter("unread")} aria-pressed={filter === "unread"} className={`rounded-full px-3 py-1.5 ${filter === "unread" ? "bg-white text-violet shadow-soft" : "text-ink-soft"}`}>{locale === "fa" ? "خوانده‌نشده" : "Unread"}</button>
        </div>
        {hasUnread && <button onClick={markAll} className="text-[11px] font-semibold text-violet">{t.markAllRead}</button>}
      </div>
      {visible.length === 0 ? <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{filter === "unread" ? locale === "fa" ? "اعلان خوانده‌نشده‌ای نداری." : "No unread notifications." : t.empty}</p> :
      <ul className="flex flex-col gap-2">
        {visible.map((n) => (
          <NotificationRow key={n.id} notification={n} locale={locale} onRead={(id) => setItems((prev) => prev.map((x) => (x.id === id ? { ...x, is_read: true } : x)))} />
        ))}
      </ul>}
    </div>
  );
}

function NotificationRow({ notification, locale, onRead }: { notification: AppNotification; locale: Locale; onRead: (id: string) => void }) {
  const title = locale === "en" ? notification.title_en || notification.title : notification.title;
  const body = locale === "en" ? notification.body_en || notification.body : notification.body;
  const date = new Date(notification.created_at).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US", { month: "short", day: "numeric" });

  function onClick(e: MouseEvent) {
    if (!notification.href) e.preventDefault();
    if (!notification.is_read) {
      onRead(notification.id);
      markNotificationRead(notification.id);
    }
  }

  const content = (
    <div className={`flex items-start gap-3 rounded-card border p-3.5 ${notification.is_read ? "border-line bg-surface" : "border-teal/30 bg-sage-soft"}`}>
      {!notification.is_read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-teal" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        <p className={`text-sm ${notification.is_read ? "font-medium text-ink-soft" : "font-semibold text-ink"}`} dir="auto">
          {title}
        </p>
        {body && (
          <p className="mt-0.5 text-[13px] leading-5 text-ink-faint" dir="auto">
            {body}
          </p>
        )}
      </div>
      <span className="shrink-0 text-[11px] text-ink-faint" dir="ltr">
        {date}
      </span>
    </div>
  );

  return <li>{notification.href ? <Link href={notification.href} onClick={onClick}>{content}</Link> : <button onClick={onClick} className="block w-full text-start">{content}</button>}</li>;
}
