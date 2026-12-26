import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { ApprovedArt, type ApprovedArtName } from "@/components/approved-dlgn/art";
import { GUIDE_COPY as g } from "@/components/approved-dlgn/guide-copy";
import "@/components/approved-dlgn/approved.css";
import { formatNumber, MESSAGES, type Messages } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.guide.metaTitle };
}

const keys = ["home","courses","bookstore","library","aiHub","koreaLife","planner","dictionary","achievements","account","install"] as const satisfies readonly (keyof Messages["guide"]["topics"])[];

export default async function GuidePage() {
  const { m, locale } = await getMessages();
  const t = m.guide, original = MESSAGES[locale].guide;
  const tr = (pair: readonly [string | null, string | null], custom?: string, defaultCopy?: string) => custom !== undefined && custom !== defaultCopy ? custom : pair[locale === "fa" ? 0 : 1] ?? "";
  const steps = (pairs: readonly (readonly [string | null,string | null])[], custom?: readonly string[], defaults?: readonly string[]) => <ol className="gn-steps">{pairs.map((pair,i)=><li key={i}><span className="gn-stepnum">{formatNumber(i+1, locale)}</span><span>{tr(pair,custom?.[i],defaults?.[i])}</span></li>)}</ol>;
  return <div className="kf-approved-dlgn" data-page="guide">
    <header className="gn-header"><Link href="/account/help" className="gn-back" aria-label={m.account.helpPage.title}><ApprovedArt name="guide0"/></Link><h1>{t.title}</h1><span className="gn-head-spacer"/></header>
    <div className="gn-guide"><p className="gn-intro">{tr(g.intro,t.subtitle,original.subtitle)}</p>
      <section className="gn-start" id="welcome"><div className="gn-start-top"><div><small>{tr(g.quickLabel)}</small><h2>{tr(g.quickTitle,t.quickStart.title,original.quickStart.title)}</h2></div><div className="gn-mapart"><ApprovedArt name="guide1"/></div></div>{steps(g.quickSteps,t.quickStart.steps,original.quickStart.steps)}</section>
      <h2 className="gn-part-title">{tr(g.topicsTitle,t.topicsTitle,original.topicsTitle)}</h2>
      <div className="gn-topics">{g.topics.map((topic,i)=>{
        const customized=t.topics[keys[i]], standard=original.topics[keys[i]];
        return <details key={keys[i]} className="gn-topic" style={{"--gna":topic.color,"--gnt":topic.tint} as CSSProperties}><summary><span className="gn-topic-ico"><ApprovedArt name={topic.art as ApprovedArtName}/></span><span className="gn-topic-text"><strong>{tr(topic.title,customized.title,standard.title)}</strong><small>{tr(topic.summary,customized.summary,standard.summary)}</small></span><span className="gn-expand"><ApprovedArt name="guide3"/></span></summary><div className="gn-topic-body">{steps(topic.steps,customized.steps,standard.steps)}<div className="gn-tip"><b>{t.tipLabel}:</b> <span>{tr(topic.tip,customized.tip,standard.tip)}</span></div></div></details>;
      })}</div>
      <h2 className="gn-part-title">{tr(g.faqTitle,t.faqTitle,original.faqTitle)}</h2>
      <div className="gn-topics">{g.faq.map((item,i)=><details key={i} className="gn-topic gn-faq"><summary><strong>{tr(item.q,t.faq[i]?.q,original.faq[i]?.q)}</strong><span className="gn-expand"><ApprovedArt name="guide24"/></span></summary><div className="gn-topic-body"><p>{tr(item.a,t.faq[i]?.a,original.faq[i]?.a)}</p></div></details>)}</div>
      <section className="gn-stuck"><div><span className="gn-stuck-icon"><ApprovedArt name="guide29"/></span><span><strong>{tr(g.stuckTitle,t.stillStuck.title,original.stillStuck.title)}</strong><p>{tr(g.stuckBody,t.stillStuck.body,original.stillStuck.body)}</p></span></div><Link href="/account/help/tickets" className="gn-stuck-btn"><span>{tr(g.stuckCta,t.stillStuck.cta,original.stillStuck.cta)}</span><ApprovedArt name="guide30"/></Link></section>
    </div>
  </div>;
}
