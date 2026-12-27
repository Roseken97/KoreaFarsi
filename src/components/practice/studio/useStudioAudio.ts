"use client";
import {useCallback,useEffect,useRef,useState} from "react";

/** Real approved local recording first; Korean system voice only when present. No audio is fabricated. */
export function useStudioAudio(audioUrl?: string, audioText?: string) {
  const [status,setStatus]=useState<"idle"|"playing"|"ready"|"unavailable">("idle");
  const audio=useRef<HTMLAudioElement|null>(null);
  const ticket=useRef(0);
  const stop=useCallback(()=>{
    ++ticket.current;
    if(audio.current){audio.current.pause();audio.current=null;}
    if(typeof window!=="undefined"&&"speechSynthesis" in window) window.speechSynthesis.cancel();
  },[]);
  useEffect(()=>stop,[stop]);
  const play=useCallback((slow=false)=>{
    stop();const current=ticket.current;setStatus("playing");
    const ready=()=>{if(current===ticket.current)setStatus("ready")};
    const unavailable=()=>{if(current===ticket.current)setStatus("unavailable")};
    const native=()=>{
      if(current!==ticket.current)return;
      if(!audioText||!("speechSynthesis" in window)){unavailable();return;}
      const synth=window.speechSynthesis; const voice=synth.getVoices().find(v=>v.lang.toLowerCase().startsWith("ko"));
      if(!voice){unavailable();return;}
      const speech=new SpeechSynthesisUtterance(audioText);speech.lang="ko-KR";speech.voice=voice;speech.rate=slow?.65:.88;speech.onend=ready;speech.onerror=unavailable;
      try{synth.speak(speech)}catch{unavailable()}
    };
    if(audioUrl&&audioUrl.startsWith("/")&&!audioUrl.startsWith("//")){
      let failed=false;const el=new Audio(audioUrl);audio.current=el;el.playbackRate=slow?.75:1;el.onended=ready;
      const fallback=()=>{if(failed||current!==ticket.current)return;failed=true;el.pause();native()};
      el.onerror=fallback;void el.play().catch(fallback);
    }else native();
  },[audioUrl,audioText,stop]);
  return {status,play,stop};
}
