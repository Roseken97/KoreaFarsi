"use client";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { ApprovedArt, type ApprovedArtName } from "@/components/approved-dlgn/art";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/notifications/actions";
import type { AppNotification } from "@/lib/notifications/types";
import { formatNumber, type Locale } from "@/lib/i18n/config";

export function NotificationsList({ notifications, locale }: { notifications: AppNotification[]; locale: Locale }) {
  const tr = (fa: string, en: string) => locale === "fa" ? fa : en;
  const [items,setItems] = useState(notifications);
  const [filter,setFilter] = useState<"all"|"unread">("all");
  const unreadCount=items.filter(n=>!n.is_read).length;
  const visible=filter==="unread"?items.filter(n=>!n.is_read):items;
  async function markAll() {
    await markAllNotificationsRead().then(result=>{
      if(result.ok) setItems(prev=>prev.map(n=>({...n,is_read:true})));
    });
  }
  return <div className="gn-notify">
    <section className="gn-nhero"><div className="gn-nhero-copy"><span className="gn-nko">{tr("خبرهای تو","Your updates")}</span><h2>{tr("هیچ خبری رو از دست نده","Never miss an update")}</h2><p>{tr("خریدها، پاسخ‌های پشتیبانی و خبرهای حساب، همه همین‌جا.","Purchases, support replies and account updates, right here.")}</p><span className="gn-unread-badge"><span className="gn-live-dot"/><b>{formatNumber(unreadCount,locale)}</b><span>{tr("خوانده‌نشده","unread")}</span></span></div><div className="gn-nhero-art"><ApprovedArt name="notifications1"/></div></section>
    <div className="gn-ncontrols"><div className="gn-filter"><button type="button" aria-pressed={filter==="all"} onClick={()=>setFilter("all")}>{tr("همه","All")}</button><button type="button" aria-pressed={filter==="unread"} onClick={()=>setFilter("unread")}>{tr("خوانده‌نشده","Unread")}</button></div><button type="button" className="gn-readall" disabled={!unreadCount} onClick={markAll}><ApprovedArt name="notifications2"/><span>{tr("همه رو خوانده‌شده علامت بزن","Mark all as read")}</span></button></div>
    {visible.length>0?<div className="gn-nlist">{visible.map(n=><NotificationRow key={n.id} notification={n} locale={locale} onRead={id=>setItems(prev=>prev.map(x=>x.id===id?{...x,is_read:true}:x))}/>)}</div>:<section className="gn-empty"><div className="gn-empty-art"><ApprovedArt name="notifications9"/></div><h3>{filter==="unread"&&items.length?tr("اعلان خوانده‌نشده‌ای نداری.","No unread notifications."):tr("هنوز اعلانی نداری.","You have no notifications yet.")}</h3><p>{tr("وقتی خبر جدیدی داشته باشی، این‌جا نمایش داده می‌شه.","New updates will appear here.")}</p></section>}
  </div>;
}

function NotificationRow({ notification:n, locale, onRead }: {notification:AppNotification; locale:Locale; onRead:(id:string)=>void}) {
  const tr=(fa:string,en:string)=>locale==="fa"?fa:en;
  const title=locale==="en"?n.title_en||n.title:n.title;
  const body=locale==="en"?n.body_en||n.body:n.body;
  const date=new Date(n.created_at).toLocaleDateString(locale==="fa"?"fa-IR":"en-US",{month:"short",day:"numeric"});
  const href=n.href && /^\/(?![\/\\])/.test(n.href) ? n.href : null;
  let color="#956bc7",tint="#eee4fa",category=tr("کوریافارسی","KoreaFarsi"),art:ApprovedArtName="notifications7";
  if(href?.startsWith("/library")) {color="#51a991";tint="#e6f7ef";category=tr("کتابخانه","Library");art="notifications3"}
  else if(href?.startsWith("/account/help/tickets")) {color="#c26a9c";tint="#fae3f0";category=tr("پشتیبانی","Support");art="notifications5"}
  else if(href?.startsWith("/courses")) {color="#6179d5";tint="#e7efff";category=tr("دوره‌ها","Courses");art="guide4"}
  async function read() {if(!n.is_read){const result=await markNotificationRead(n.id);if(result.ok)onRead(n.id)}}
  const content=<><span className="gn-nicon"><ApprovedArt name={art}/></span><span className="gn-nbody"><span className="gn-nmeta"><span className="gn-ncat">{category}</span><small className="gn-ntime">{date}</small></span><strong className="gn-title" dir="auto">{title}</strong>{body&&<span className="gn-desc" dir="auto">{body}</span>}<span className="gn-nbottom"><span>{href?tr("مشاهدهٔ جزئیات","View details"):tr("خوانده‌شده علامت بزن","Mark as read")}</span><ApprovedArt name="notifications4"/></span></span><i className="gn-indicator" aria-hidden="true"/></>;
  const style={"--gna":color,"--gnt":tint} as CSSProperties;
  return href?<Link href={href} className="gn-ncard" style={style} data-gn-read={n.is_read} onClick={()=>{void read()}}>{content}</Link>:<button type="button" className="gn-ncard" style={style} data-gn-read={n.is_read} onClick={read}>{content}</button>;
}
