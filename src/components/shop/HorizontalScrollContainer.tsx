"use client";
import { useId, type CSSProperties, type ReactNode } from "react";
import { ApprovedCourseArt, type ApprovedCourseArtKey } from "@/components/courses/approved-course-art";

export type ShopLane = "four-skills" | "specialized" | "books" | "mini";
const lanes: Record<ShopLane,{ink:string;tint:string;art:ApprovedCourseArtKey}> = {
  "four-skills": {ink:"#5979b9",tint:"#eaf0ff",art:"fourLane"},
  specialized: {ink:"#7c58af",tint:"#f3e8fb",art:"specialLane"},
  books: {ink:"#a75c76",tint:"#fce9ee",art:"bookLane"},
  mini: {ink:"#377f77",tint:"#e6f5f0",art:"miniLane"},
};
export function HorizontalScrollContainer({children,title,lane="four-skills"}:{children:ReactNode;title?:string;lane?:ShopLane}) {
  const id=useId();
  const style={"--lane-ink":lanes[lane].ink,"--lane-tint":lanes[lane].tint} as CSSProperties;
  return <section className="store-lane" style={style} aria-labelledby={title?id:undefined}>
    {title&&<div className="store-lane-tag"><div className="lane-tag-inner"><ApprovedCourseArt name={lanes[lane].art} className="lane-tag-icon"/><h2 id={id}>{title}</h2></div></div>}
    <div className="store-lane-scroll" tabIndex={0} role="region" aria-labelledby={title?id:undefined}>{children}</div>
  </section>;
}
