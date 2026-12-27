"use client";
import { useEffect,useRef,useState } from "react";
import { usePathname,useRouter } from "next/navigation";
import { ApprovedArt } from "@/components/approved-dlgn/art";
import { markNotificationRead } from "@/lib/notifications/actions";
import type { Locale } from "@/lib/i18n/config";

type Notice={id:string;seenKey:string;href:string;title:string;body:string|null};
const inSession=new Set<string>();
function seen(key:string){try{return inSession.has(key)||localStorage.getItem(key)==="1"}catch{return inSession.has(key)}}
function remember(key:string){inSession.add(key);try{localStorage.setItem(key,"1")}catch{/* session fallback */}}

export function AnnouncementPopup({locale,notices}:{locale:Locale;notices:Notice[]}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [active,setActive]=useState<Notice|null>(null);
  const opened=useRef(false);
  const pathname=usePathname(),router=useRouter();
  const home=pathname==="/home";
  const tr=(fa:string,en:string)=>locale==="fa"?fa:en;
  useEffect(()=>{
    if(!home){
      opened.current=false;
      dialog.current?.close();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActive(null);
      return;
    }
    if(opened.current)return;
    const candidate=notices.find(n=>!seen(n.seenKey));
    if(!candidate)return;
    opened.current=true;
    // The eligibility and deduplication check requires browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(candidate);
  },[home,notices]);
  useEffect(()=>{
    const el=dialog.current;
    if(home&&active&&el&&!el.open){el.showModal();remember(active.seenKey)}
  },[home,active]);
  if(!home||!active)return null;
  function dismiss(){dialog.current?.close();setActive(null)}
  function openDetails(){
    if(!active)return;
    const {id,href}=active;
    dismiss();
    void markNotificationRead(id);
    router.push(href);
  }
  return <dialog id="kfAnnouncement" ref={dialog} aria-labelledby="kfATitle" aria-describedby={active.body?"kfABody":undefined} onClose={()=>setActive(null)} onCancel={dismiss} onClick={ev=>{if(ev.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dismiss()}}}>
    <button className="kf-a-close" type="button" onClick={dismiss} aria-label={tr("بستن","Close")}>×</button><div className="kf-a-art"><ApprovedArt name="popup0"/></div><div className="kf-a-kicker">새 소식 · {tr("اعلان جدید","New announcement")}</div><h2 id="kfATitle" tabIndex={-1}>{active.title}</h2>{active.body&&<p id="kfABody">{active.body}</p>}<div className="kf-a-actions"><button type="button" className="kf-a-detail" onClick={openDetails}>{tr("مشاهدهٔ جزئیات","View details")}</button><button type="button" className="kf-a-later" onClick={dismiss}>{tr("بعداً می‌بینم","Later")}</button></div>
  </dialog>;
}
