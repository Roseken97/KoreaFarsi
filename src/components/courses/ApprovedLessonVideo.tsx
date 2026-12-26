"use client";
import { useRef, useState } from "react";
import { PlayIcon } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import { mediaFallback } from "@/components/media/mediaFallback";

function timestamp(seconds:number){if(!Number.isFinite(seconds))return "—:—";const rounded=Math.max(0,Math.floor(seconds));return `${Math.floor(rounded/60)}:${String(rounded%60).padStart(2,"0")}`;}
/** Actual signed lesson video. Approved central play/pause and bottom time/scrubber controls keep the native media element and progress callback. */
export function ApprovedLessonVideo({src,locale,onFinished}:{src:string;locale:Locale;onFinished:()=>void}){
 const ref=useRef<HTMLVideoElement>(null), frame=useRef<HTMLDivElement>(null);const [playing,setPlaying]=useState(false),[time,setTime]=useState(0),[duration,setDuration]=useState(0),[muted,setMuted]=useState(false);
 const fa=locale==="fa";
 function toggle(){const el=ref.current;if(!el)return;if(el.paused)void el.play().catch(()=>{});else el.pause()}
 function full(){const el=frame.current;const video=ref.current as (HTMLVideoElement & {webkitEnterFullscreen?:()=>void})|null;if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{});return}if(el?.requestFullscreen)void el.requestFullscreen().catch(()=>video?.webkitEnterFullscreen?.());else video?.webkitEnterFullscreen?.()}
 return <div ref={frame} className="cl-video kf-live-video">
 <video ref={ref} src={src} onError={mediaFallback} playsInline controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback onContextMenu={e=>e.preventDefault()} preload="metadata"
 onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)} onDurationChange={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)} onEnded={onFinished}/>
 <button type="button" className={`cl-play vid-center-play ${playing?"kf-playing":""}`} aria-label={playing?(fa?"توقف ویدئو":"Pause video"):(fa?"پخش ویدئو":"Play video")} onClick={toggle}>{playing?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM14 5h3v14h-3z"/></svg>:<PlayIcon/>}</button>
 <div className="cl-video-controls vid-controls" dir="ltr"><input className="kf-video-seek" type="range" min={0} max={Math.max(duration,0.01)} step={.1} value={Math.min(time,duration)} aria-label={fa?"موقعیت پخش":"Playback position"} onChange={e=>{const el=ref.current;if(el){el.currentTime=Number(e.target.value);setTime(el.currentTime)}}}/><div className="vid-toolbar"><span className="vid-time">{timestamp(time)} <span>/</span> {duration?timestamp(duration):"—:—"}</span><div className="vid-end"><button className="vid-mini-control" type="button" aria-label={muted?(fa?"وصل صدا":"Unmute"):(fa?"قطع صدا":"Mute")} onClick={()=>{const el=ref.current;if(el){el.muted=!el.muted;setMuted(el.muted)}}}>{muted?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6m0-6-4 6"/></svg>:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>}</button><button type="button" className="vid-mini-control" onClick={full} aria-label={fa?"تمام‌صفحه":"Fullscreen"}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button></div></div></div>
 </div>;
}
