import type { Metadata } from "next";
import { ContactLinks, configuredSupportChannels } from "@/components/ContactLinks";
import { HelpIcon, TicketIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ListGroup, ListRow } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.helpPage.title };
}

export default async function HelpPage() {
  const { m, locale } = await getMessages();
  const fa = locale !== "en";
  const t = m.account.helpPage;

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <p className="mb-4 text-sm leading-6 text-ink-soft">{fa ? "برای پشتیبانی حساب، خرید یا دوره از تیکت استفاده کنید." : "Start with a ticket for help with your account, purchases or courses."}</p>

      <ListGroup>
        <ListRow href="/account/help/tickets" Icon={TicketIcon} title={t.ticketsCta.title} body={t.ticketsCta.body} tone="bg-sage-soft text-teal-deep" />
        <ListRow href="/account/help/guide" Icon={HelpIcon} title={m.guide.helpRow.title} body={m.guide.helpRow.body} tone="bg-gold-soft text-gold-deep" />
      </ListGroup>

      <div className="mt-6">
        <h2 className="mb-2 text-sm font-bold text-ink">{fa ? "اگر نمی‌توانید تیکت ثبت کنید" : "If you cannot open a ticket"}</h2>
        {configuredSupportChannels().length === 0 ? <Notice>{t.noChannels}</Notice> : <ContactLinks m={m} />}
      </div>
    </div>
  );
}
