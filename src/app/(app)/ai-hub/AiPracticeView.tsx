"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { startBot, type BotReaction, type BotEngine } from "@/components/ai-hub/bot/engine";
import { useI18n } from "@/lib/i18n/client";
import { ApprovedAiArt } from "@/components/ai-hub/ApprovedAiUi";

const cards = [
  { href:"chat", ko:"채팅", fa:["چت عمومی","سؤال‌هات رو از دستیار بپرس."], en:["General chat","Ask the assistant your questions."], c:"#af5a91", b:"#fceaf3", t:"#f7d8eb", move:"hop" },
  { href:"writing", ko:"쓰기", fa:["اصلاح رایتینگ","متنت رو بفرست و بازخورد بگیر."], en:["Writing feedback","Submit your text for feedback."], c:"#cb7883", b:"#fff1ed", t:"#f9dce1", move:"wave" },
  { href:"grammar", ko:"문법", fa:["گرامر","قواعد رو با مثال یاد بگیر."], en:["Grammar","Learn grammar with examples."], c:"#506ab7", b:"#f1f5ff", t:"#d9e3ff", move:"wink" },
  { href:"speak", ko:"대화", fa:["مکالمه","مکالمهٔ متنی رو تمرین کن."], en:["Conversation","Practise written conversations."], c:"#7c57b9", b:"#f4eefa", t:"#e4d3fa", move:"nod" },
] as const;
export function AiPracticeView({ unread = false }: { unread?: boolean }) {
  const {m,locale}=useI18n();
  const en=locale==="en";
  const [cue,setCue]=useState<{move:BotReaction;id:number}|null>(null);
  return <div className="mini-profile-page">
    <header className="mini-profile-bar">
      <Link href="/ai-hub/profile" className="mini-profile-entry mini-profile-icon-btn" aria-label={en?"Assistant profile":"پروفایل دستیار"}><ApprovedAiArt name="hubProfile"/></Link>
      <div className="mini-profile-actions">
        <Link href="/account/help/guide" aria-label={m.guide.helpRow.title}><ApprovedAiArt name="hubAction0"/></Link>
        <Link href="/notifications" aria-label={m.aiPractice.hub.notifications}><ApprovedAiArt name="hubAction1"/>{unread&&<span className="absolute end-1 top-1 size-2 rounded-full bg-[#ff5fb8]"/>}</Link>
        <Link href="/home" data-to="home" aria-label={en?"Back":"بازگشت"}><ApprovedAiArt name="hubAction2"/></Link>
      </div>
    </header>
    <section className="mini-light-hero">
      <div className="mini-light-heading"><span lang="ko" dir="ltr">안녕하세요!</span><h1>{en?"Hello!":"سلام!"}</h1><p>{en?"I’m KoreaFarsi’s personal assistant. How can I help you?":"من دستیار اختصاصی کوریافارسی‌ام. چه کمکی می‌تونم بهت بکنم؟"}</p></div>
      <div className="mini-light-stage"><div className="mini-seoul-skyline" aria-hidden="true"/><div className="mini-light-ring" aria-hidden="true"/><div className="mini-light-orb"><ApprovedAiArt name="hubOrb"/></div>
        <ApprovedHubRobot cue={cue} />
      </div>
    </section>
    <div className="mini-light-section-title"><h2>{en?"Practise with the assistant":"با دستیار تمرین کن"}</h2><span>{en?"4 activities":"۴ قابلیت"}</span></div>
    <div className="mini-light-grid">{cards.map((card,i)=><Link key={card.href} href={`/ai-hub/${card.href}`} className="mini-light-card" style={{"--mc":card.c,"--mb":card.b,"--mt":card.t} as CSSProperties} onPointerEnter={()=>setCue(prev=>({move:card.move,id:(prev?.id??0)+1}))}>
      <span className="mini-light-card-top"><span className="mini-light-art"><ApprovedAiArt name={`hubArt${i}`}/></span>{i===0?<small lang="ko" dir="ltr">{card.ko}</small>:<span className="mini-paid-label"><span className="mini-pro-badge" title={en?"Assistant subscription":"ویژه اشتراک دستیار"}>✦ PRO</span><small lang="ko" dir="ltr">{card.ko}</small></span>}</span>
      <strong>{(en?card.en:card.fa)[0]}</strong><span className="mini-light-desc">{(en?card.en:card.fa)[1]}</span><span className="mini-light-arrow"><ApprovedAiArt name="hubArrow"/></span>
    </Link>)}</div>
  </div>;
}

/** Same canvas/engine and dimensions as the approved prototype, without a second speech bubble. */
function ApprovedHubRobot({cue}:{cue:{move:BotReaction;id:number}|null}) {
 const host=useRef<HTMLDivElement>(null), canvas=useRef<HTMLCanvasElement>(null), engine=useRef<BotEngine|null>(null);
 const [ready,setReady]=useState(false),[bubble,setBubble]=useState("화이팅! ✦");
 useEffect(()=>{
   if(!host.current||!canvas.current)return;
   let j=0;
   const bot=startBot({canvas:canvas.current,stage:host.current,base:"/ai-hub/bot",align:"center",topRoom:0,onReady:()=>setReady(true),onTap:where=>setBubble(where==="head"?"안녕! ✦":"좋아요! ♡")});
   engine.current=bot;
   const timer=window.setInterval(()=>{
     const moves:BotReaction[]=["wink","look","nod","wave"];
     if(!bot.busy()&&!document.hidden&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){bot.react(moves[j++%moves.length]);setBubble(["화이팅! ✦","안녕! ✦","좋아요! ✦","반가워요! ✦"][j%4]);}
   },6200);
   return()=>{window.clearInterval(timer);bot.destroy();engine.current=null};
 },[]);
 useEffect(()=>{if(cue&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches)engine.current?.react(cue.move)},[cue]);
 return <><div ref={host} className={`mini-light-robot ${ready?"live-ready":""}`}><canvas ref={canvas} className="mini-live-canvas" aria-label="دستیار، ربات متحرک با تبلت"/></div><div className="mini-light-bubble" lang="ko" dir="ltr">{bubble}</div></>;
}
