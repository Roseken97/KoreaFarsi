"use client";
import {useState} from "react";
import {useI18n} from "@/lib/i18n/client";
import {HaruPage,HaruHero,HaruCategories,HaruShelf} from "./ApprovedHaru";

export function KDramaHome(){
  const {locale}=useI18n();const en=locale==="en";
  const [query,setQuery]=useState<string|null>(null);
  const [cat,setCat]=useState("all");
  const [tab,setTab]=useState<"series"|"dialogue"|"saved">("series");
  // This route currently has no published catalogue or saved-content model. No sample titles are presented as actual releases.
  return <HaruPage section="k-drama" search query={query} onQuery={setQuery}>
    <HaruHero section="k-drama"/><HaruCategories section="k-drama" active={cat} onChange={setCat}/>
    <div className="hs-drama-tabs">
      {([["series",en?"Series":"سریال‌ها"],["dialogue",en?"Dialogues":"دیالوگ‌ها"],["saved",en?"Saved":"ذخیره‌شده‌ها"]] as const).map(([k,label])=><button type="button" key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{label}</button>)}
    </div>
    {tab==="saved"?<p className="hs-empty">{en?"Nothing saved yet.":"هنوز چیزی ذخیره نکرده‌ای."}</p>:<HaruShelf section="k-drama" index={tab==="series"?1:2} empty={en?"No K-Drama content is available yet.":"هنوز محتوایی برای کی‌دراما منتشر نشده."}/>}
  </HaruPage>;
}
