"use client";
import { useEffect, useRef, useState } from "react";
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";
import { HorizontalScrollCard, type ApprovedCardTone } from "@/components/shop/HorizontalScrollCard";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import Image from "next/image";
export type StoreMiniPlan={id:string;name:string;price:number;duration_days:number;public_code:string;recommended:boolean;public_chat_quota:number;conversation_quota:number;writing_53_quota:number;writing_54_quota:number};
function PlanCard({plan,locale,index}:{plan:StoreMiniPlan;locale:"fa"|"en";index:number}) {
 const [panel,setPanel]=useState<"purchase"|"details"|null>(null);const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(panel&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[panel]);const fa=locale==="fa"; const n=(v:number)=>new Intl.NumberFormat(fa?"fa-IR":"en-US").format(v);
 const code=`${plan.public_code??""} ${plan.name}`.toLowerCase();
 const tone:ApprovedCardTone=/\bpro\b|پرو|حرفه.?ای/u.test(code)?"pro":/plus|پلاس/u.test(code)?"plus":/starter|استارتر|پایه/u.test(code)?"starter":(["starter","plus","pro"] as const)[Math.min(index,2)];
 const grade=tone.charAt(0).toUpperCase()+tone.slice(1);
 const info=fa?`${n(plan.duration_days)} روز · ${n(plan.conversation_quota)} نوبت مکالمه · ${n(plan.writing_53_quota+plan.writing_54_quota)} تصحیح رایتینگ`:`${n(plan.duration_days)} days · ${n(plan.conversation_quota)} conversation turns · ${n(plan.writing_53_quota+plan.writing_54_quota)} writing corrections`;
 return <>
 <HorizontalScrollCard title={plan.name} badge={fa?`${n(plan.duration_days)} روز`:`${n(plan.duration_days)} days`} tone={tone} price={Number(plan.price)} actionLabel="" actionHref={null} locale={locale}
 medal={<Image src={`/course-approved/KoreaFarsi-Membership-${grade}.svg`} alt="" width={104} height={118} className="store-metal-badge" />}
 extraActions={<><button className="approved-add" type="button" onClick={()=>setPanel("purchase")}><ApprovedCourseArt name="cart"/>{fa?"خرید اشتراک":"Buy subscription"}</button><button type="button" className="approved-details" onClick={()=>setPanel("details")}>{fa?"مشاهده جزئیات":"View details"}<ApprovedCourseArt name="detailArrow"/></button></>}/>
 {panel&&<dialog ref={dialog} className="kf-plan-dialog" aria-label={plan.name} onClose={()=>setPanel(null)}><div><header><strong>{plan.name}</strong><button autoFocus type="button" onClick={()=>setPanel(null)} aria-label={fa?"بستن":"Close"}>×</button></header><p>{info}</p><ul>{[fa?`${n(plan.public_chat_quota)} پیام چت عمومی`:`${n(plan.public_chat_quota)} general chat messages`,fa?`${n(plan.conversation_quota)} پیام مکالمه`:`${n(plan.conversation_quota)} conversation turns`,fa?`${n(plan.writing_53_quota)} تصحیح سؤال ۵۳`:`${n(plan.writing_53_quota)} Q53 corrections`,fa?`${n(plan.writing_54_quota)} تصحیح سؤال ۵۴`:`${n(plan.writing_54_quota)} Q54 corrections`].map(v=><li key={v}>{v}</li>)}</ul><MiniPlanPurchaseButton code={plan.public_code}/></div></dialog>}
 </>;
}
export function MiniPlansStoreSection({plans,locale}:{plans:StoreMiniPlan[];locale:"fa"|"en"}) {
 const fa=locale==="fa";
 return <HorizontalScrollContainer title={fa?"اشتراک دستیار":"Assistant subscriptions"} lane="mini">{plans.length?plans.map((p,i)=><PlanCard key={p.id} plan={p} index={i} locale={locale}/>):<p className="shop-empty-small kf-empty-lane">{fa?"فعلاً پلنی برای نمایش منتشر نشده.":"No plans are published yet."}</p>}</HorizontalScrollContainer>;
}
