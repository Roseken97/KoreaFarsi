"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";
import { HorizontalScrollCard, type ApprovedCardTone } from "@/components/shop/HorizontalScrollCard";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import { useCart } from "@/lib/bookstore/cart";
import Image from "next/image";
import { formatPrice } from "@/lib/bookstore/format";
export type StoreMiniPlan={id:string;name:string;price:number;duration_days:number;public_code:string;recommended:boolean;public_chat_quota:number;public_chat_daily_limit?:number;conversation_quota:number;writing_53_quota:number;writing_54_quota:number};
function PlanCard({plan,locale,index}:{plan:StoreMiniPlan;locale:"fa"|"en";index:number}) {
 const [panel,setPanel]=useState(false);const dialog=useRef<HTMLDialogElement>(null);
 const {planCode,selectPlan}=useCart();
 const selected=planCode===plan.public_code;
 useEffect(()=>{if(panel&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[panel]);
 const fa=locale==="fa"; const n=(v:number)=>new Intl.NumberFormat(fa?"fa-IR":"en-US").format(v);
 const name=plan.name.toLowerCase(), code=(plan.public_code??"").toLowerCase();
 // Prefer explicit names; shared prefixes like mini_plus_starter are not the Plus tier.
 const tier=(v:string):ApprovedCardTone|null=>/\bpro\b|پرو|حرفه.?ای/u.test(v.replace(/_/g," "))?"pro":/starter|استارتر|پایه/u.test(v)?"starter":/\bplus\b|پلاس/u.test(v.replace(/_/g," "))?"plus":null;
 const explicitTier=tier(name)??tier(code);
 const tone:ApprovedCardTone=explicitTier??(["starter","plus","pro"] as const)[Math.min(index,2)];
 const recommended=explicitTier==="plus";
 const grade=tone.charAt(0).toUpperCase()+tone.slice(1);
 const duration=fa?`${n(plan.duration_days)} روز`:`${n(plan.duration_days)} days`;
 const features=fa?["چت عمومی",`${n(plan.conversation_quota)} مکالمه`,`${n(plan.writing_53_quota+plan.writing_54_quota)} رایتینگ`]:["Chat",`${n(plan.conversation_quota)} talks`,`${n(plan.writing_53_quota+plan.writing_54_quota)} writing`];
 const dailyChat=plan.public_chat_daily_limit;
 const chatDetail=typeof dailyChat==="number"?(fa?`${n(dailyChat)} پیام چت عمومی در روز`:`${n(dailyChat)} general chat messages per day`):(fa?"چت عمومی":"General chat");
 function add(){selectPlan(plan.public_code)}
 const purchase=selected?<Link className="approved-add" href="/bookstore/cart"><ApprovedCourseArt name="cart"/>{fa?"مشاهده سبد خرید":"View cart"}</Link>:<button className="approved-add" type="button" onClick={add}><ApprovedCourseArt name="cart"/>{fa?"افزودن به سبد خرید":"Add to cart"}</button>;
 return <>
 <HorizontalScrollCard title={plan.name} badge={duration} features={features} tone={tone} recommended={recommended} price={Number(plan.price)} actionLabel="" actionHref={null} locale={locale}
 medal={<Image src={`/course-approved/KoreaFarsi-Membership-${grade}.svg`} alt="" width={104} height={118} className="store-metal-badge" />}
 extraActions={<>{purchase}<button type="button" className="approved-details" onClick={()=>setPanel(true)}>{fa?"مشاهده جزئیات":"View details"}<ApprovedCourseArt name="detailArrow"/></button></>}/>
 {panel&&<dialog ref={dialog} className="kf-plan-dialog kf-plan-compact-details" aria-label={plan.name} onClose={()=>setPanel(false)}><div><header><strong>{plan.name}</strong><button autoFocus type="button" onClick={()=>dialog.current?.close()} aria-label={fa?"بستن":"Close"}>×</button></header><span className="kf-plan-duration">{duration}</span>
 <ul>{[chatDetail,fa?`${n(plan.conversation_quota)} پیام مکالمه`:`${n(plan.conversation_quota)} conversation turns`,fa?`${n(plan.writing_53_quota)} تصحیح سؤال ۵۳`:`${n(plan.writing_53_quota)} Q53 corrections`,fa?`${n(plan.writing_54_quota)} تصحیح سؤال ۵۴`:`${n(plan.writing_54_quota)} Q54 corrections`].map(v=><li key={v}>{v}</li>)}</ul>
 <div className="kf-plan-cart-summary"><strong>{formatPrice(Number(plan.price), locale)}</strong>{selected?<Link href="/bookstore/cart" className="kf-plan-cart-cta">{fa?"مشاهده سبد خرید":"View cart"}</Link>:<button className="kf-plan-cart-cta" type="button" onClick={add}>{fa?"افزودن به سبد خرید":"Add to cart"}</button>}</div>
 <p className="kf-plan-cart-note">{fa?"در هر خرید یک نوع اشتراک انتخاب می‌شود.":"Select one subscription per purchase."}</p></div></dialog>}
 </>;
}
export function MiniPlansStoreSection({plans,locale}:{plans:StoreMiniPlan[];locale:"fa"|"en"}) {
 const fa=locale==="fa";
 return <HorizontalScrollContainer title={fa?"اشتراک دستیار":"Assistant subscriptions"} lane="mini">{plans.length?plans.map((p,i)=><PlanCard key={p.id} plan={p} index={i} locale={locale}/>):<p className="shop-empty-small kf-empty-lane">{fa?"فعلاً پلنی برای نمایش منتشر نشده.":"No plans are published yet."}</p>}</HorizontalScrollContainer>;
}
