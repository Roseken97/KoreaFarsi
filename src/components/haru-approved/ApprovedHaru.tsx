"use client";
import Link from "next/link";
import { useId, type CSSProperties, type ReactNode } from "react";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useI18n } from "@/lib/i18n/client";
import { HARU_MAIN, HARU_SUB, type HaruSection } from "./art";
import "./approved.css";

const local = (text: readonly string[], locale: string) => text[locale === "en" ? 1 : 0];
export const haruVars = (s: string) => Object.fromEntries(s.split(";").filter(Boolean).map(p=>p.split(":"))) as CSSProperties;

/** IDs are made unique per instance, preserving exact SVG geometry and all gradient references. */
function svgWithId(svg: string, instance: string) {
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  for (const id of ids) {
    const next = `${instance}-${id}`;
    svg = svg.replaceAll(`id="${id}"`,`id="${next}"`).replaceAll(`url(#${id})`,`url(#${next})`).replaceAll(`href="#${id}"`,`href="#${next}"`);
  }
  return svg;
}
export function ExactArt({svg, className}: {svg: string; className?: string}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return <span aria-hidden="true" className={className} dangerouslySetInnerHTML={{__html:svgWithId(svg,id)}} />;
}
export function HaruMainHero() {
  const {locale}=useI18n();
  const a=HARU_MAIN;
  return <section className="haru-hero">
    <div className="haru-hero-copy"><div className="haru-brand"><span className="haru-wordmark" dir="ltr">Haru<span>Korea</span></span><span lang="ko" dir="ltr">하루코리아</span></div>
      <h1>{local(a.hero[0],locale)}</h1><p>{local(a.hero[1],locale)}</p></div>
    <ExactArt className="haru-branch" svg={a.branch}/><ExactArt className="haru-city" svg={a.city}/>
  </section>;
}
export function HaruMainGrid({images,videos}: {images: Partial<Record<string,string|null>>;videos: Partial<Record<string,string|null>>}) {
  const {locale}=useI18n();
  return <><div className="haru-section-title"><h2>{locale==="en"?"Sections":"بخش‌ها"}</h2></div><div className="haru-grid">
    {HARU_MAIN.cards.map(c=>{
      const route=`/korea-life/${c.key}`;
      const image=images[`koreaLife.${c.key}`],video=videos[`koreaLife.${c.key}`];
      return <Link key={c.key} href={route} data-route={route} className="haru-card" style={haruVars(c.style)}>
        <div className="haru-card-visual">
          {image || video ? <CoverMedia image={image} video={video} sizes="195px" className="object-cover"/> : <ExactArt className="haru-art" svg={c.art}/>}
          <span className="haru-card-top"><ExactArt className="haru-mini-icon" svg={c.icon}/><small lang="ko" dir="ltr">{c.ko}</small></span>
        </div>
        <div className="haru-card-detail"><div className="haru-card-text"><strong>{local(c.text[0],locale)}</strong><small>{local(c.text[1],locale)}</small></div><div className="haru-card-bottom"><ExactArt className="haru-arrow" svg={c.arrow}/></div></div>
      </Link>;
    })}
  </div></>;
}
export function HaruMainHeader(){
  const {locale}=useI18n();
  return <header className="haru-main-header"><Link href="/home" aria-label={locale==="en"?"Back to home":"بازگشت به خانه"} className="haru-main-back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></Link><strong>HaruKorea</strong></header>;
}
export function HaruPage({section,children,query,onQuery,search=false}: {section:HaruSection;children:ReactNode;query?:string|null;onQuery?:(value:string|null)=>void;search?:boolean}){
  const {locale}=useI18n();const a=HARU_SUB[section];
  return <div className="hs-page" data-haru-section={section} style={haruVars(a.style)}>
    <header className="hs-header"><ExactArt className="hs-avatar" svg={a.avatar}/><span className="hs-headcopy"><strong>{local(a.title,locale)}</strong><small lang="ko" dir="ltr">{a.ko}</small></span><div className="hs-actions">
      {search && onQuery && <button type="button" className="hs-round" aria-label={locale==="en"?"Search":"جستجو"} aria-expanded={query!==null} onClick={()=>onQuery(query===null?"":null)}><ExactArt svg={a.search}/></button>}
      <Link href="/korea-life" className="hs-round hs-back" aria-label={locale==="en"?"Back":"بازگشت"}><ExactArt svg={a.back}/></Link>
    </div></header>
    {search && onQuery && query!=null && <input className="hs-search" value={query} autoFocus onChange={e=>onQuery(e.target.value)} placeholder={a.placeholder?local(a.placeholder,locale):undefined} dir="auto"/>}
    {children}
  </div>;
}
export function HaruHero({section,onPlay, ctaHref, image, video}: {section:HaruSection;onPlay?:()=>void;ctaHref?:string;image?:string|null;video?:string|null}) {
  const {locale}=useI18n(); const a=HARU_SUB[section];
  return <section className="hs-hero">{image||video?<div className="hs-hero-art hs-admin-art"><CoverMedia image={image} video={video} sizes="160px"/></div>:<ExactArt className="hs-hero-art" svg={a.heroArt}/>}<div className="hs-hero-text"><small lang="ko" dir="ltr">{a.ko}</small><h1>{local(a.heroText[0],locale)}</h1><p>{local(a.heroText[1],locale)}</p>
    {onPlay && a.heroText[2] && <button type="button" className="hs-hero-cta" onClick={onPlay}>{local(a.heroText[2],locale)}<ExactArt svg={a.play}/></button>}
    {ctaHref && <Link className="hs-hero-cta" href={ctaHref}>{locale==="en"?"Explore":"مشاهده"}<ExactArt svg={a.link||a.back}/></Link>}
  </div></section>;
}
export function HaruCategories({section,active="all",onChange,disabled=false}: {section:HaruSection;active?:string;onChange:(key:string)=>void;disabled?:boolean}){
  const {locale}=useI18n();const a=HARU_SUB[section];
  return <><div className="hs-title"><h2>{local(a.headings[0],locale)}</h2></div><div className="hs-categories" data-count={a.categories.length}>
    {a.categories.map(c=><button type="button" className="hs-category" key={c.key} aria-pressed={active===c.key} disabled={disabled&&c.key!=="all"} onClick={()=>onChange(c.key)}><ExactArt className="hs-cat-icon" svg={c.svg}/><b>{local(c.text,locale)}</b></button>)}
  </div></>;
}
export function HaruShelf({section,index,href,children,empty,compact=false}: {section:HaruSection;index:number;href?:string;children?:ReactNode;empty?:string;compact?:boolean}) {
  const {locale}=useI18n();const a=HARU_SUB[section];const title=a.headings[index];
  return <section className={compact?"hs-shelf-row":undefined}><div className="hs-title"><h2>{title?local(title,locale):""}</h2>{href&&<Link className="hs-link" href={href}>{locale==="en"?"See all":"همه"}<ExactArt svg={a.link||a.back}/></Link>}</div>
    {children}{!children && empty && <p className="hs-empty">{empty}</p>}
  </section>;
}
export function HaruGrid({children}:{children:ReactNode}){return <div className="hs-media-grid">{children}</div>;}
export function HaruMedia({section,href,onClick,title,subtitle,image,video,index=0,kind,playing=false,extra}: {section:HaruSection;href?:string;onClick?:()=>void;title:string;subtitle?:string|null;image?:string|null;video?:string|null;index?:number;kind?:string;playing?:boolean;extra?:ReactNode}) {
  const a=HARU_SUB[section];
  const separate=!!(href&&onClick);
  const playContent=playing?<span aria-hidden="true">Ⅱ</span>:<ExactArt svg={a.play}/>;
  const body=<><div className="hs-cover" style={{"--sample":index%2} as CSSProperties}>{image||video?<CoverMedia image={image} video={video} sizes="190px"/>:<ExactArt className="hs-cover-art" svg={a.cover}/>}
    {!separate&&<span className="hs-play">{playContent}</span>}{extra}</div><div className="hs-media-copy"><strong dir="auto">{title}</strong>{subtitle&&<small dir="auto">{subtitle}</small>}</div></>;
  if(separate)return <article className={`hs-media hs-media-action ${kind||""}`}><Link href={href!} className="hs-media-link">{body}</Link><button type="button" className="hs-play" onClick={onClick} aria-label={title}>{playContent}</button></article>;
  return href?<Link href={href} className={`hs-media ${kind||""}`}>{body}</Link>:<button type="button" onClick={onClick} className={`hs-media ${kind||""}`}>{body}</button>;
}
export function HaruShortcut({section,index,href,full=false}: {section:HaruSection;index:number;href:string;full?:boolean}){
  const {locale}=useI18n();const a=HARU_SUB[section].shortcuts[index];if(!a)return null;
  return <Link href={href} className={`hs-shortcut${full?" hs-full":""}`}><ExactArt svg={a.art}/><strong>{local(a.text,locale)}</strong><ExactArt className="hs-shortcut-arrow" svg={a.arrow}/></Link>;
}
