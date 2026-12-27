/* eslint-disable @next/next/no-img-element -- approved local SVG/webp art and dynamic account avatars */
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TALK_TOPICS } from "@/components/chat/talk-topics";
import type { ConversationHub as Hub } from "@/lib/ai-modes/types";
import { ApprovedAiArt, AiModeSwitch, AiBack } from "@/components/ai-hub/ApprovedAiUi";

export const LEVEL_CHOICES = [{id:"beginner",fa:"مبتدی",en:"Beginner"},{id:"elementary",fa:"مقدماتی",en:"Elementary"},{id:"intermediate",fa:"متوسط",en:"Intermediate"},{id:"advanced",fa:"پیشرفته",en:"Advanced"}] as const;
const topicColors=["sky","pink","peach","mint","lilac","rose","pink","sky"];
const topicKo=["여행","쇼핑","카페 · 식당","직장 · 면접","대학교","병원","자기소개","택시 · 지하철"];
export function TopicCloud({ fa, onChoose }: { fa:boolean; onChoose?: (topic:string)=>void }) {
 return <div className="cv-topic-pill-cloud">{TALK_TOPICS.map((t,i)=>{
 const body=<><span className={`cv-soft cv-${topicColors[i]}`}><ApprovedAiArt name={`topic${i}`}/></span><span className="cv-pill-copy"><strong>{fa?t.fa:t.en}</strong><span className="cv-ko" lang="ko" dir="ltr">{topicKo[i]}</span></span></>;
 return onChoose?<button key={t.en} type="button" className={`cv-topic cv-${topicColors[i]}`} onClick={()=>onChoose(t.en)}>{body}</button>:<Link key={t.en} className={`cv-topic cv-${topicColors[i]}`} href={`/ai-hub/speak/free?topic=${encodeURIComponent(t.en)}`}>{body}</Link>;
 })}</div>;
}

export function ConversationHub({ hub,fa }: { hub:Hub;fa:boolean }) {
 const [topics,setTopics]=useState(true);
 const [level,setLevel]=useState<string>("beginner");
 useEffect(()=>{try{const saved=localStorage.getItem("kf:chat:talk-level"); if(saved&&LEVEL_CHOICES.some(x=>x.id===saved)){
 // eslint-disable-next-line react-hooks/set-state-in-effect
 setLevel(saved);}}catch{}},[]);
 return <div className="mini-cv cv-speak-page cv-conversation-hub">
 <div className="cv-top cv-curved-top"><AiBack href="/ai-hub" fa={fa}/><div className="cv-title">{fa?"مکالمه با دستیار":"Talk with the assistant"}<small lang="ko" dir="ltr">대화</small></div><Link href="/ai-hub/profile" className="cv-icon" aria-label={fa?"پروفایل دستیار":"Assistant profile"}><ApprovedAiArt name="cvProfile"/></Link></div>
 <div className="cv-convo-greeting"><div className="cv-convo-avatar"><span className="cv-convo-portrait"><img src="/ai-hub/exact/convo-greeting.webp" alt="" /></span><span className="cv-convo-mini-star">✧</span></div><div className="cv-greeting-bubble"><span className="cv-greeting-ko" lang="ko" dir="ltr">우리 같이 이야기해요!</span><h2>{fa?"بیا با هم حرف بزنیم!":"Let’s talk together!"}</h2><p>{fa?"امروز چه نوع مکالمه‌ای رو دوست داری؟":"What kind of conversation would you like today?"}</p></div></div>
 <div className="cv-choose-modes">
  <Link href="/ai-hub/speak/free" className="cv-choose cv-free-choose"><span className="cv-choose-icon"><ApprovedAiArt name="conversationMode0"/></span><span><strong>{fa?"مکالمه آزاد":"Free conversation"}</strong><small>{fa?"هر چیزی که دوست داری":"Talk about anything"}</small></span><i><ApprovedAiArt name="chooseArrow"/></i></Link>
  <button type="button" className="cv-choose cv-topic-choose" onClick={()=>setTopics(x=>!x)} aria-pressed={topics}><span className="cv-choose-icon"><ApprovedAiArt name="conversationMode1"/></span><span><strong>{fa?"مکالمه موضوعی":"Topic conversation"}</strong><small>{fa?"با پیشنهادهای دستیار":"Choose a suggested topic"}</small></span><i><ApprovedAiArt name="chooseArrow"/></i></button>
 </div>
 {topics&&<div className="cv-topic-suggestions"><div className="cv-mini-ask"><div className="cv-mini-ask-avatar"><span className="cv-ask-portrait"><img src="/ai-hub/exact/convo-greeting.webp" alt=""/></span></div><div className="cv-ask-bubble"><b>{fa?"دوست داری دربارهٔ چی صحبت کنیم؟":"What shall we talk about?"}</b><p>{fa?"یکی رو انتخاب کن تا اولین سؤال رو ازت بپرسم.":"Choose one and I’ll ask the first question."}</p></div></div>
 <div className="cv-hub-level"><small>{fa?"سطح مکالمه":"Conversation level"}</small><div className="cv-levels">{LEVEL_CHOICES.map(l=><button type="button" key={l.id} aria-pressed={level===l.id} onClick={()=>{setLevel(l.id);try{localStorage.setItem("kf:chat:talk-level",l.id)}catch{}}}>{fa?l.fa:l.en}</button>)}</div></div>
 <TopicCloud fa={fa}/></div>}
 {/* Preserve the real linked lesson practice route and its progress. */}
 <Link href="/ai-hub/speak/lesson" className="cv-intro-card block"><strong>{fa?"تمرین مکالمه درس":"Lesson conversation"}</strong>{hub.total>0&&<p>{hub.completed}/{hub.total}</p>}</Link>
 <AiModeSwitch mode="talk" fa={fa}/>
 </div>;
}
