import type { Metadata } from "next";
import Link from "next/link";
import { ApprovedArt } from "@/components/approved-dlgn/art";
import "@/components/approved-dlgn/approved.css";
import { getMyNotifications } from "@/lib/notifications/queries";
import { getMessages } from "@/lib/i18n/server";
import { NotificationsList } from "./NotificationsList";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.notifications.metaTitle };
}

export default async function NotificationsPage() {
  const [{ m, locale }, notifications] = await Promise.all([getMessages(), getMyNotifications()]);
  return <div className="kf-approved-dlgn" data-page="notifications"><header className="gn-header"><Link href="/home" className="gn-back" aria-label={m.common.backHome}><ApprovedArt name="notifications0"/></Link><h1>{m.notifications.title}</h1><span className="gn-head-spacer"/></header><NotificationsList notifications={notifications} locale={locale}/></div>;
}
