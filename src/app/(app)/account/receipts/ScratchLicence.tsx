"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

type Point = { x: number; y: number };

/** The approved embossed gold hologram, revealing only the already authorized receipt's issued licence. */
export function ScratchLicence({ code, en, testOnly = false }: { code: string; en: boolean; testOnly?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const current = useRef<Point[] | null>(null);
  const frame = useRef(0);
  const [revealed, setRevealed] = useState(false);
  const [painted, setPainted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [testInput, setTestInput] = useState("");
  const [testActivated, setTestActivated] = useState(false);
  const [testError, setTestError] = useState(false);

  useEffect(() => {
    const foil = canvas.current;
    if (!foil || revealed) return;
    function paint() {
      if (!foil) return;
      const ctx = foil.getContext("2d", { willReadFrequently: true });
      const { width: cssW, height: cssH } = foil.getBoundingClientRect();
      if (!ctx || !cssW || !cssH) return;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      foil.width = Math.round(cssW * ratio);
      foil.height = Math.round(cssH * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      const g = ctx.createLinearGradient(0, cssH, cssW, 0);
      const gold: [number, string][] = [[0,"#a76f26"],[.10,"#d4a54d"],[.22,"#fff0bb"],[.32,"#e3bf73"],[.43,"#b7893f"],[.54,"#f8e6ab"],[.66,"#fff5cf"],[.76,"#d3a454"],[.87,"#f0d093"],[1,"#b48637"]];
      gold.forEach(([p,c]) => g.addColorStop(p,c));
      ctx.fillStyle = g; ctx.fillRect(0,0,cssW,cssH);
      ctx.save();ctx.globalAlpha=.16;ctx.lineWidth=.55;
      for(let i=-cssH;i<cssW+cssH;i+=3.8){ctx.strokeStyle=i%11.4<1?"#8b581e":"#fff7dd";ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+cssH,cssH);ctx.stroke();}
      ctx.globalAlpha=.07;ctx.strokeStyle="#fff";for(let i=0;i<cssW+cssH;i+=5.2){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i-cssH,cssH);ctx.stroke();}ctx.restore();
      const prism=ctx.createLinearGradient(0,0,cssW,cssH);
      const prismatic:[number,string][]=[[0,"#ffffff00"],[.27,"#ffffff00"],[.34,"#e8c5ed26"],[.40,"#d5e7db36"],[.47,"#fff7d700"],[.69,"#ffffff00"],[.76,"#fffdfd70"],[.82,"#ffffff00"],[1,"#ffffff00"]];
      prismatic.forEach(([p,c])=>prism.addColorStop(p,c));ctx.fillStyle=prism;ctx.fillRect(0,0,cssW,cssH);
      const bevel=ctx.createLinearGradient(0,0,0,cssH);
      bevel.addColorStop(0,"#fff4cb");bevel.addColorStop(.24,"#b58339");bevel.addColorStop(.68,"#e9c977");bevel.addColorStop(1,"#9f6b23");
      ctx.lineWidth=1.5;ctx.strokeStyle=bevel;ctx.beginPath();ctx.roundRect(.9,.9,cssW-1.8,cssH-1.8,7);ctx.stroke();
      ctx.strokeStyle="#fff5ccaa";ctx.lineWidth=.7;ctx.beginPath();ctx.roundRect(2.2,2.1,cssW-4.4,cssH-4.4,5.5);ctx.stroke();
      ctx.save();ctx.fillStyle="#fff9df66";ctx.beginPath();ctx.roundRect(5,2.4,Math.max(0,cssW-10),1.3,1);ctx.fill();ctx.restore();
      for(const path of strokes.current) erase(ctx,path,cssW,cssH);
      setPainted(true);
    }
    const observer = new ResizeObserver(paint);
    observer.observe(foil); paint();
    return () => observer.disconnect();
  }, [revealed]);

  function check() {
    const foil=canvas.current;const ctx=foil?.getContext("2d",{willReadFrequently:true});
    if(!foil || !ctx || !foil.width || !foil.height)return;
    const data=ctx.getImageData(0,0,foil.width,foil.height).data;
    let erased=0,total=0;
    for(let i=3;i<data.length;i+=4*13){total++;if(data[i]<100)erased++;}
    if(total && erased/total>=.90){current.current=null;setRevealed(true);}
  }
  function scratch(e:PointerEvent<HTMLCanvasElement>) {
    const foil=e.currentTarget,ctx=foil.getContext("2d",{willReadFrequently:true}),r=foil.getBoundingClientRect();
    if(!ctx||!current.current||!r.width||!r.height||revealed)return;
    const p={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
    const last=current.current.at(-1);current.current.push(p);
    erase(ctx,last?[last,p]:[p],r.width,r.height);
    if(++frame.current%3===0)check();
  }
  function start(e:PointerEvent<HTMLCanvasElement>) {
    if(revealed||(e.pointerType==="mouse"&&e.button!==0))return;
    e.preventDefault();current.current=[];strokes.current.push(current.current);
    e.currentTarget.setPointerCapture(e.pointerId);scratch(e);
  }
  function stop(e:PointerEvent<HTMLCanvasElement>) {
    if(current.current){current.current=null;check();}
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  }
  async function copy() {
    if(!revealed)return;
    try{await navigator.clipboard.writeText(code);setCopied(true);setCopyError(false);}
    catch{setCopyError(true);}
  }

  return <div className="license">
    <div className="license-heading"><span>{testOnly ? (en ? "Sample course licence" : "لایسنس آزمایشی دوره") : (en ? "Course licence" : "لایسنس دوره")}</span><span>{testOnly ? (en ? "DEMO · cannot be redeemed" : "نمایشی · غیرقابل فعال‌سازی واقعی") : (en ? "Activation key" : "کلید فعال‌سازی")}</span></div>
    <div className={`license-line ${painted || revealed ? "foil-painted" : ""} ${revealed ? "revealed" : ""}`}>
      <strong className="license-code" aria-hidden={!revealed}>{revealed ? code : "••••-••••-••••-••••"}</strong>
      <button className="copy-license" disabled={!revealed} onClick={copy} type="button" aria-label={en ? "Copy licence code" : "کپی لایسنس"}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>{copied ? (en ? "Copied" : "کپی شد") : en ? "Copy" : "کپی"}</span>
      </button>
      <canvas className={`scratch-foil ${revealed ? "revealed" : ""}`} ref={canvas} aria-hidden="true" onPointerDown={start} onPointerMove={scratch} onPointerUp={stop} onPointerCancel={stop}/>
    </div>
    {!revealed && <div className="scratch-instructions"><span>{en ? "Scratch the hologram completely to reveal the code" : "برای دیدن کد، هولوگرام را کامل خراش بدهید"}</span><button className="reveal-accessible" type="button" onClick={() => {const foil=canvas.current;foil?.getContext("2d")?.clearRect(0,0,foil.width,foil.height);current.current=null;setRevealed(true);}}>{en ? "Clear all foil" : "پاک کردن کامل پوشش"}</button></div>}
    {testOnly && revealed && <form className="mt-3 space-y-2" onSubmit={(event) => {
      event.preventDefault();
      const matches = testInput.trim().toUpperCase() === code.toUpperCase();
      setTestActivated(matches); setTestError(!matches);
    }}>
      <label htmlFor="test-licence-input" className="block text-xs font-semibold">{en ? "Try entering the sample code" : "ورود آزمایشی کد لایسنس"}</label>
      <input id="test-licence-input" dir="ltr" value={testInput} onChange={(event) => setTestInput(event.target.value)} placeholder="TEST-KF-XXXX-XXXX-XXXX" className="w-full rounded-lg border border-white bg-white/80 px-3 py-2 font-mono text-xs" />
      <button type="submit" className="rounded-lg bg-[#754963] px-4 py-2 text-xs font-bold text-white">{en ? "Try activation" : "امتحان فعال‌سازی"}</button>
      {testActivated && <p role="status" className="text-xs font-bold">{en ? "Sample activation succeeded. The real code will be enabled on this device after purchase." : "فعال‌سازی نمایشی موفق بود. کد واقعی پس از خرید روی دستگاه فعال می‌شود."}</p>}
      {testError && <p role="alert" className="text-xs text-red-700">{en ? "Enter the same sample code shown above." : "همان کد آزمایشی نمایش‌داده‌شده را وارد کن."}</p>}
    </form>}
    <p className="license-note" aria-live="polite">{copyError ? (en ? "Copy unavailable. Select the visible code manually." : "کپی خودکار ممکن نیست؛ کد را انتخاب و کپی کنید.") : testOnly ? (en ? "This code is for preview only and cannot activate a real device." : "این کد فقط برای نمایش فرایند است و دستگاه واقعی را فعال نمی‌کند.") : (en ? "Your personal licence code. To enter a course on this device, open " : "این کد اختصاصی شماست؛ برای ورود به دوره روی این دستگاه به ")}
      {!copyError && !testOnly && <LinkLicence en={en}/>}
    </p>
  </div>;
}
function LinkLicence({en}:{en:boolean}) {return <a href="/auth/verify-device?next=/courses">{en ? "device activation." : "فعال‌سازی لایسنس مراجعه کنید."}</a>;}
function erase(ctx:CanvasRenderingContext2D,points:Point[],w:number,h:number){
  if(!points.length)return;
  ctx.globalCompositeOperation="destination-out";ctx.strokeStyle="#000";ctx.fillStyle="#000";ctx.lineWidth=14;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();if(points.length===1){ctx.arc(points[0].x*w,points[0].y*h,7,0,Math.PI*2);ctx.fill();}else{
    ctx.moveTo(points[0].x*w,points[0].y*h);for(const p of points.slice(1))ctx.lineTo(p.x*w,p.y*h);ctx.stroke();
  }
}
