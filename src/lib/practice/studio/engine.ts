import { randomInt } from "node:crypto";
import { isScored, normalizeAnswer, validateBankPayload, questionKey, type BankItem, type PublicQuestion, type Stage, type StudioSummary } from "./types";
export type Mark={questionId:string;correct:boolean|null};
export type Snapshot={private:BankItem;public:PublicQuestion};
export function shuffle<T>(items:readonly T[]):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
/** Avoid identical prompts; prioritize recent missed concepts, vary skill/kind, ensure half assessed. */
export function chooseRound(bank:BankItem[],stage:Stage,count:number,weak:Set<string>):Snapshot[]{
  const valid=shuffle(bank.filter(x=>x.stage===stage&&x.status==="approved"&&validateBankPayload(x.kind,x.payload)));
  const seen=new Set<string>();
  const pool=valid.filter(x=>{const key=questionKey(x.kind,x.payload);if(seen.has(key))return false;seen.add(key);return true;});
  const out:BankItem[]=[];
  while(out.length<count&&pool.length){
    const usedScored=out.filter(x=>isScored(x.kind)).length;
    const mustScore=Math.ceil(count/2)-usedScored>=count-out.length;
    const last=out.at(-1);
    const available=pool.filter(x=>!mustScore||isScored(x.kind));
    if(!available.length)break;
    const rank=(x:BankItem)=>(weak.has(x.concept)?4:0)+(x.skill!==last?.skill?2:0)+(x.kind!==last?.kind?2:0)-(x.concept===last?.concept?5:0)-out.filter(y=>y.concept===x.concept).length*2;
    available.sort((a,b)=>rank(b)-rank(a));
    const selected=available[0];out.push(selected);pool.splice(pool.indexOf(selected),1);
  }
  if(out.length!==count||out.filter(x=>isScored(x.kind)).length<Math.ceil(count/2))return [];
  return out.map(snapshot);
}
function snapshot(item:BankItem):Snapshot{const payload=validateBankPayload(item.kind,item.payload)!;const safe={...payload};delete safe.answer;delete safe.explanation;
    if(safe.options)safe.options=shuffle(safe.options);
    if(safe.tokens)safe.tokens=shuffle(safe.tokens);
    if(safe.pairs){const rights=shuffle(safe.pairs.map(v=>v.right));safe.pairs=safe.pairs.map((v,i)=>({left:v.left,right:rights[i]}));}
    return {private:{...item,payload},public:{id:item.id,concept:item.id,skill:item.skill,kind:item.kind,payload:safe}};
  }
/** In guided/application rounds, schedule a different exercise for the missed concept after two intervening questions. */
export function adaptAfterMistake(round:Snapshot[],index:number,bank:BankItem[],stage:Stage):Snapshot[]{
  if(stage===3||index+3>=round.length)return round;
  const missed=round[index].private,target=index+3;
  const alt=round.findIndex((q,i)=>i>index&&q.private.concept===missed.concept&&q.private.kind!==missed.kind&&isScored(q.private.kind));
  if(alt>=0){if(alt===target)return round;const result=[...round];[result[alt],result[target]]=[result[target],result[alt]];return result;}
  const used=new Set(round.map(q=>q.private.id));const usedKeys=new Set(round.map(q=>questionKey(q.private.kind,q.private.payload)));
  const candidate=shuffle(bank.filter(q=>q.stage===stage&&q.status==="approved"&&q.concept===missed.concept&&q.kind!==missed.kind&&isScored(q.kind)===isScored(round[target].private.kind)&&!used.has(q.id)&&!usedKeys.has(questionKey(q.kind,q.payload))&&validateBankPayload(q.kind,q.payload)))[0];
  if(!candidate)return round;const result=[...round];result[target]=snapshot(candidate);return result;
}
export function grade(item:BankItem,response:unknown,selfCheck:unknown):boolean|null|undefined{
  const {kind,payload:p}=item;
  if(!isScored(kind))return selfCheck===true&&response==="done"?null:undefined;
  const a=p.answer;
  if(kind==="type"){
    if(typeof response!=="string"||!response.trim()||response.length>300)return undefined;
    return (Array.isArray(a)?a:[a]).some(v=>typeof v==="string"&&normalizeAnswer(v)===normalizeAnswer(response));
  }
  if(kind==="match"||kind==="build"||kind==="order"){
    if(!Array.isArray(a)||!Array.isArray(response)||response.length!==a.length||!response.every(v=>typeof v==="string"&&v.length<=250)||new Set(response).size!==response.length)return undefined;
    const allowed=kind==="match"?p.pairs?.map(v=>v.right):p.tokens?.map(v=>v.id);
    if(!response.every(v=>allowed?.includes(v)))return undefined;
    return a.every((v,i)=>v===response[i]);
  }
  if(typeof response!=="string"||!p.options?.some(o=>o.id===response))return undefined;
  return response===a;
}
/** Feedback never sends internal IDs where a Korean label is available. */
export function answerLabel(item:BankItem):string|string[]{
  const a=item.payload.answer??"";
  const label=(v:string)=>item.payload.options?.find(o=>o.id===v)?.label??item.payload.tokens?.find(o=>o.id===v)?.label??v;
  return Array.isArray(a)?a.map(label):label(a);
}
export function summarize(round:Snapshot[],marks:Mark[],stage:Stage,pass:number):StudioSummary{
  const skills=new Map<BankItem["skill"],{skill:BankItem["skill"];correct:number;assessed:number}>();
  const mistakes:StudioSummary["mistakes"]=[];
  let assessed=0,correct=0;
  for(let i=0;i<marks.length;i++){
    const m=marks[i],q=round[i]?.private;if(!q||m.questionId!==q.id||m.correct===null)continue;
    assessed++;if(m.correct)correct++;
    const stat=skills.get(q.skill)??{skill:q.skill,correct:0,assessed:0};stat.assessed++;if(m.correct)stat.correct++;skills.set(q.skill,stat);
    if(!m.correct)mistakes.push({concept:q.concept,prompt:q.payload.prompt,answer:answerLabel(q),explanation:q.payload.explanation??""});
  }
  const score=assessed?Math.round(correct/assessed*100):null;
  return {stage,score,pass,passed:marks.length===round.length&&assessed>=Math.ceil(round.length/2)&&score!==null&&score>=pass,correct,assessed,total:round.length,skills:[...skills.values()],mistakes,saved:false};
}
