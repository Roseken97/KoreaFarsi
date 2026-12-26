"use client";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import { flattenLessons,isLessonUnlocked,lessonNumbers,type LessonKind,type UnitWithLessons } from "@/lib/courses/types";
import { LESSON_KIND_STYLES,LESSON_TONE_CYCLE,LESSON_TONES,type LessonTone } from "@/lib/courses/lessonKinds";
import { UNIT_ICONS } from "@/lib/courses/unitIcons";
import { formatNumber,type Locale } from "@/lib/i18n/config";
type Labels={unitCount:string;collapseUnit:string;expandUnit:string};
const hues={
 lavender:["#ae8ad2","#eadcf8","#7550aa"],mint:["#2a9c82","#aaeedd","#1f7a66"],amber:["#ffb72b","#fff0c8","#d88e00"],rose:["#e98a8f","#f8ced1","#b24e58"],sky:["#7690ea","#d8e1fb","#4c5fb5"],celadon:["#a881d5","#eadcf8","#7550aa"],coral:["#e98a8f","#f8ced1","#b24e58"],ember:["#c5776c","#fbe8e2","#af655b"],blush:["#d29bb7","#f8e1ed","#ad627f"],gold:["#ebb574","#f8e1ae","#9a6418"],bronze:["#b27652","#f6d5bd","#9a6418"],ink:["#6a6e86","#d8d9e3","#454860"]
};
function toneStyle(tone:LessonTone) {
 const key=(Object.keys(LESSON_TONES) as (keyof typeof LESSON_TONES)[]).find(k=>LESSON_TONES[k]===tone)??"lavender";
 const [toneColor,light,ink]=hues[key];return {"--ot-tone":toneColor,"--ot-light":light,"--ot-ink":ink} as CSSProperties;
}
export function LessonList({courseSlug,units,progress,locale,emptyLabel,kindLabels,labels,unlockAll=false}:{courseSlug:string;units:UnitWithLessons[];progress:Record<string,boolean>;locale:Locale;emptyLabel:string;kindLabels:Record<LessonKind,string>;labels:Labels;unlockAll?:boolean}) {
 const [collapsed,setCollapsed]=useState<Set<string>>(()=>new Set());
 if(!units.length)return <p className="shop-empty-small">{emptyLabel}</p>;
 const flat=flattenLessons(units), firstOpen=flat.find(l=>!progress[l.id])?.id??null, numbers=lessonNumbers(flat);
 function toggle(id:string){setCollapsed(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next})}
 return <>{units.map(unit=>{
  const Icon=UNIT_ICONS[unit.icon??"book"];const open=!collapsed.has(unit.id),completed=unit.lessons.filter(l=>progress[l.id]).length;
  return <section className="ot-unit" key={unit.id}>
   <button type="button" className="ot-unit-head" onClick={()=>toggle(unit.id)} aria-expanded={open} aria-label={open?labels.collapseUnit:labels.expandUnit}><span className="ot-unit-node" aria-hidden="true"/><span className="ot-unit-copy"><b dir="auto">{locale==="en"?unit.title_en||unit.title:unit.title}</b><small>{labels.unitCount.replace("{done}",formatNumber(completed,locale)).replace("{total}",formatNumber(unit.lessons.length,locale))}</small></span><ApprovedCourseArt name="unitChevron" className="ot-unit-chevron"/></button>
   <div className="ot-unit-rows" hidden={!open}>{unit.lessons.map(lesson=>{
    const num=numbers.get(lesson.id),done=Boolean(progress[lesson.id]),current=!done&&lesson.id===firstOpen,unlocked=unlockAll||done||isLessonUnlocked(units,progress,lesson.id);
    const kind=lesson.kind?LESSON_KIND_STYLES[lesson.kind]:null; const tone=kind?.tone??LESSON_TONE_CYCLE[((num??1)-1)%LESSON_TONE_CYCLE.length];
    const BadgeIcon=kind?.icon??Icon;const title=locale==="en"?lesson.title_en||lesson.title:lesson.title;
    const state=!unlocked?"locked":done?"done":current?"current":"open";
    const content=<><span className="ot-badge">{unit.icon==="number"&&!kind&&num!==undefined?<span dir="ltr">{formatNumber(num,locale)}</span>:<BadgeIcon width={22} height={22}/>}</span><span className="ot-copy"><b dir="auto">{title}</b>{lesson.kind&&<small>{kindLabels[lesson.kind]}</small>}</span>{unlocked?<span className="ot-segments" aria-hidden="true">{[0,1,2].map(n=><i key={n} className={n<(done?3:current?1:0)?"lit":""}/>)}</span>:<ApprovedCourseArt name="shield" className="ot-shield"/>}</>;
    return <div key={lesson.id} className={`ot-timeline-row ${state}`} style={toneStyle(tone)}><span className="ot-node" aria-hidden="true"><i/></span>{unlocked?<Link className="ot-lesson-card" href={`/courses/${courseSlug}/lessons/${lesson.id}`} aria-label={title}>{content}</Link>:<button type="button" className="ot-lesson-card" aria-label={title} disabled>{content}</button>}</div>;
   })}</div>
  </section>;
 })}</>;
}
