import { getMyNotifications } from "@/lib/notifications/queries";
import { getMessages } from "@/lib/i18n/server";
import { AnnouncementPopup } from "./AnnouncementPopup";
import "@/components/approved-dlgn/approved.css";

/** Only existing, authenticated, user-specific course or platform update notices qualify. */
export default async function AuthorizedAnnouncementPopup() {
  const [items,{locale}] = await Promise.all([getMyNotifications(),getMessages()]);
  const eligible = items.filter(n=>!n.is_read && !!n.href && /^\/(?:courses|account\/updates)(?:[/?#]|$)/.test(n.href));
  if(!eligible.length)return null;
  return <AnnouncementPopup locale={locale} notices={eligible.map(n=>({
    id:n.id, seenKey:`kf-announcement:${n.user_id}:${n.id}`, href:n.href!,
    title:locale==="en"?n.title_en||n.title:n.title,
    body:locale==="en"?n.body_en||n.body:n.body,
  }))}/>;
}
