export const PROFILES = ["hangul","beginner","intermediate","advanced","topik1","topik2"] as const;
export type Profile = typeof PROFILES[number];
export const SKILLS = ["hangul","vocabulary","listening","grammar","reading","writing","speaking"] as const;
export type Skill = typeof SKILLS[number];
export const KINDS = ["build","trace","vocab","match","listen","grammar","order","type","read","dialogue","shadow","topik"] as const;
export type Kind = typeof KINDS[number];
export type Stage = 1|2|3;
export type Counts = [number,number,number];
export type Option = {id:string;label:string};
export type PublicPayload = {
  prompt:string; subtitle?:string; ko?:string; context?:string; audioText?:string; audioUrl?:string; image?:string;
  options?:Option[]; tokens?:Option[]; pairs?:{left:string;right:string}[]; slots?:number; layout?: "vertical"|"horizontal"|"final"|"horizontal-final";
};
export type Payload = PublicPayload & {answer?:string|string[];explanation?:string};
export type BankItem = {id:string;course_id:string;lesson_id:string;concept:string;stage:Stage;skill:Skill;kind:Kind;payload:Payload;status:"draft"|"approved"|"archived";source:string;source_revision?:string;updated_at?:string};
export type PublicQuestion = {id:string;concept:string;skill:Skill;kind:Kind;payload:PublicPayload};
export type StudioAvailability = {pass:number;counts:Counts;best:[number|null,number|null,number|null];profile:Profile};
export type Result<T> = {ok:true;data:T}|{ok:false;error:string};
export type StudioSummary = {stage:Stage;score:number|null;pass:number;passed:boolean;correct:number;assessed:number;total:number;skills:{skill:Skill;correct:number;assessed:number}[];mistakes:{concept:string;prompt:string;answer:string|string[];explanation:string}[];saved:boolean};
export type StartResult = {sessionId:string;stage:Stage;pass:number;question:PublicQuestion;index:number;total:number};
export type AnswerResult = {feedback:{correct:boolean|null;explanation?:string;answer?:string|string[]}|null;next:PublicQuestion|null;index:number;total:number;summary?:StudioSummary};
export const isScored = (kind:Kind) => kind !== "trace" && kind !== "shadow";
const record = (v:unknown): v is Record<string,unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v:unknown,max=500): v is string => typeof v==="string" && v.trim().length>0 && v.length<=max;
const distinct = (v:string[]) => new Set(v).size===v.length;
const localAudio=/^\/practice-audio\/[a-zA-Z0-9_/-]+\.(?:mp3|wav|ogg)$/i;
const localImage=/^\/(?:practice|practice-studio)\/[a-zA-Z0-9_/-]+\.(?:png|webp|jpe?g|svg)$/i;
function opts(v:unknown, max=12):v is Option[] {
  return Array.isArray(v)&&v.length>=2&&v.length<=max&&v.every(o=>record(o)&&str(o.id,64)&&str(o.label,250))&&distinct(v.map(o=>o.id));
}
export function normalizeAnswer(v:string){return v.normalize("NFC").trim().replace(/\s+/gu," ");}
export function validateBankPayload(kind:Kind,raw:unknown):Payload|null {
  if(!KINDS.includes(kind)||!record(raw)||!str(raw.prompt,400))return null;
  const p:Payload={prompt:raw.prompt.trim()};
  for(const key of ["subtitle","ko","context","audioText","explanation"] as const){
    if(raw[key]!==undefined&&raw[key]!==null&&raw[key]!==""){if(!str(raw[key],key==="context"?2500:1000))return null;p[key]=raw[key].trim();}
  }
  if(raw.audioUrl){if(!str(raw.audioUrl,300)||!localAudio.test(raw.audioUrl)||raw.audioUrl.includes("..")||!p.audioText)return null;p.audioUrl=raw.audioUrl;}
  if(raw.image){if(!str(raw.image,300)||!localImage.test(raw.image)||raw.image.includes(".."))return null;p.image=raw.image;}
  if(kind==="listen"&&!p.audioText)return null;
  if(kind==="shadow"&&!p.audioText)return null;
  if(kind==="trace"&&!p.ko)return null;
  if(!isScored(kind))return p;
  if(!p.explanation)return null;
  const a=raw.answer;
  if(kind==="match"){
    if(!Array.isArray(raw.pairs)||raw.pairs.length<2||raw.pairs.length>6||!raw.pairs.every(v=>record(v)&&str(v.left,150)&&str(v.right,150)))return null;
    const pairs=raw.pairs as {left:string;right:string}[];
    if(!distinct(pairs.map(v=>v.left))||!distinct(pairs.map(v=>v.right)))return null;
    if(!Array.isArray(a)||a.length!==pairs.length||!a.every((v,i)=>v===pairs[i].right))return null;
    p.pairs=pairs.map(v=>({left:v.left,right:v.right}));p.answer=[...a];return p;
  }
  if(kind==="build"||kind==="order"){
    if(!opts(raw.tokens)||!Array.isArray(a)||!a.length||a.length>raw.tokens.length||!a.every(v=>str(v,64)&&raw.tokens instanceof Array&&raw.tokens.some(t=>t.id===v))||!distinct(a))return null;
    if(kind==="build"&&(a.length<2||a.length>3))return null;
    p.tokens=raw.tokens.map(v=>({id:v.id,label:v.label}));p.answer=[...a];p.slots=a.length;if(raw.layout!==undefined){if(!["vertical","horizontal","final","horizontal-final"].includes(String(raw.layout)))return null;p.layout=raw.layout as PublicPayload["layout"];}return p;
  }
  if(kind==="type"){
    const answers=typeof a==="string"?[a]:a;
    if(!Array.isArray(answers)||!answers.length||answers.length>10||!answers.every(v=>str(v,300)))return null;
    p.answer=[...new Set(answers.map(normalizeAnswer))];return p;
  }
  if(!opts(raw.options,6)||!str(a,64)||!raw.options.some(v=>v.id===a))return null;
  if(!distinct(raw.options.map(v=>normalizeAnswer(v.label))))return null;
  p.options=raw.options.map(v=>({id:v.id,label:v.label}));p.answer=a;return p;
}
export function questionKey(kind:Kind,payload:Payload):string{return JSON.stringify([kind,payload.prompt,payload.ko??"",payload.context??"",payload.audioText??"",payload.answer]);}
export function isReady(bank:Pick<BankItem,"stage"|"kind"|"status"|"payload">[],counts:Counts):boolean{
  return ([1,2,3] as Stage[]).every(s=>{
    const keys=new Set<string>();
    const valid=bank.filter(x=>{if(x.stage!==s||x.status!=="approved")return false;const p=validateBankPayload(x.kind,x.payload);if(!p)return false;const k=questionKey(x.kind,p);if(keys.has(k))return false;keys.add(k);return true;});
    // At least half the round is objectively assessed; practice-only drills never satisfy a score gate.
    return valid.length>=counts[s-1]&&valid.filter(x=>isScored(x.kind)).length>=Math.ceil(counts[s-1]/2);
  });
}
