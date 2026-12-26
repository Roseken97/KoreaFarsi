"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/notifications/actions";
import type { AppNotification } from "@/lib/notifications/types";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

export function NotificationsList({ notifications, locale }: { notifications: AppNotification[]; locale: Locale }) {
  const { m } = useI18n();
  const t = m.notifications;
  const [items, setItems] = useState(notifications);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const hasUnread = items.some((n) => !n.is_read);

  async function markAll() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await markAllNotificationsRead();
  }

  if (items.length === 0) {
    return <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.empty}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 rounded-[16px] border border-line bg-white p-1.5 text-xs font-bold">
        <button type="button" aria-pressed={!unreadOnly} onClick={()=>setUnreadOnly(false)} className={`rounded-xl py-2 ${!unreadOnly?"bg-violet-soft text-violet-deep":"text-ink-soft"}`}>{locale==="en"?"All":"همه"}</button>
        <button type="button" aria-pressed={unreadOnly} onClick={()=>setUnreadOnly(true)} className={`rounded-xl py-2 ${unreadOnly?"bg-violet-soft text-violet-deep":"text-ink-soft"}`}>{locale==="en"?"Unread":"خوانده‌نشده"}</button>
      </div>
      {hasUnread && (
        <button onClick={markAll} className="self-end text-sm font-semibold text-teal-deep">
          {t.markAllRead}
        </button>
      )}
      <ul className="flex flex-col gap-2">
        {(unreadOnly ? items.filter(n=>!n.is_read) : items).map((n) => (
          <NotificationRow key={n.id} notification={n} locale={locale} onRead={(id) => setItems((prev) => prev.map((x) => (x.id === id ? { ...x, is_read: true } : x)))} />
        ))}
      </ul>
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
    <div className={`flex items-start gap-3 rounded-[20px] border p-3.5 shadow-[0_7px_16px_#6252960b] ${notification.is_read ? "border-line bg-surface" : "border-[#e8e0f6] bg-[#fbf9ff]"}`}>
      <span className="relative grid size-9 shrink-0 place-items-center rounded-[12px] bg-gold-soft text-gold-deep"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12q2 2 4 0"/></svg>{!notification.is_read && <span className="absolute -end-0.5 -top-0.5 size-2 rounded-full bg-violet ring-2 ring-white"/>}</span>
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
