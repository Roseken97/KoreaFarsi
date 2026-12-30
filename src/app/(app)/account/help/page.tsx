import type { Metadata } from "next";
import { headers } from "next/headers";
import { ContactLinks, configuredChannels } from "@/components/ContactLinks";
import { HelpIcon, StarIcon, TicketIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { Notice } from "@/components/ui/Notice";
import { hostShell } from "@/lib/host";
import { getMessages } from "@/lib/i18n/server";
import { DetailGroup, DetailHero, DetailLink } from "../AccountDetailDesign";
import "../account-detail.css";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.helpPage.title };
}

export default async function HelpPage() {
  const [{ m, locale }, h] = await Promise.all([getMessages(), headers()]);
  const t = m.account.helpPage;
  const fa = locale === "fa";
  const app = hostShell(h.get("host")) === "app";

  return (
    <div className="animate-fade-up kad-page">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <div className="kad-stack">
        <DetailHero art="help" tone="mint" title={fa ? "کنارتم برای یادگیری" : "Here to help you learn"} body={t.body}/>
        <DetailGroup title={fa ? "چطور می‌تونیم کمکت کنیم؟" : "How can we help?"}>
          <DetailLink href="/account/help/guide" Icon={HelpIcon} title={m.guide.helpRow.title} body={m.guide.helpRow.body} tone="gold" />
          <DetailLink href="/account/help/tickets" Icon={TicketIcon} title={t.ticketsCta.title} body={t.ticketsCta.body} tone="lilac" />
          <DetailLink href={app ? "/account/help/feedback" : "/feedback"} Icon={StarIcon} title={fa ? "ثبت نظر دربارهٔ کوریافارسی" : "Share feedback"} body={fa ? "امتیاز بده و پیشنهادت رو برای تیم بفرست" : "Rate your experience and send suggestions"} tone="rose"/>
        </DetailGroup>
        <section className="kad-section kad-contacts">
          <h2>{fa ? "راه‌های ارتباطی" : "Contact us"}</h2>
          {configuredChannels().length === 0 ? <Notice>{t.noChannels}</Notice> : <ContactLinks m={m} />}
        </section>
      </div>
    </div>
  );
}
