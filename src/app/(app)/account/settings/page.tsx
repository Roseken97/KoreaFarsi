import { legalCopy, legalLinks } from "@/lib/legal-copy";
import type { Metadata } from "next";
import { BellIcon, GlobeIcon, PaletteIcon, ShieldIcon, TrashIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ListGroup, ListRow, RowContent } from "@/components/ui/ListRow";
import { getMessages } from "@/lib/i18n/server";
import { SoundsToggle } from "./SoundsToggle";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.settingsPage.title };
}

/** App Settings. Language and Sounds work; the rest state their status honestly. */
export default async function SettingsPage() {
  const { m, locale } = await getMessages();
  const fa = locale !== "en";
  const t = m.account.settingsPage;
  const rows = [
    { Icon: BellIcon, ...t.notifications },
    { Icon: PaletteIcon, ...t.appearance },
  ];

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <div className="flex flex-col gap-4">
        <ListGroup>
          <ListRow
            href="/account/language"
            Icon={GlobeIcon}
            title={m.account.items.language.title}
            body={m.account.items.language.body}
          />
          <SoundsToggle />
        </ListGroup>
        <ListGroup>
          {rows.map(({ Icon, title, body }) => (
            <li key={title} className="flex items-center gap-3 px-4 py-3.5">
              <RowContent Icon={Icon} title={title} body={body} badge={m.account.soonBadge} wrap />
            </li>
          ))}
        </ListGroup>
        <ListGroup>
          {legalLinks.map(({ kind, href }) => <ListRow key={kind} href={href} Icon={ShieldIcon} title={legalCopy(locale)[kind].title} />)}
          <ListRow href="/about" Icon={GlobeIcon} title={m.homepage.menu.about} />
          <ListRow href="/contact" Icon={GlobeIcon} title={m.homepage.menu.contact} />
        </ListGroup>
        <ListGroup>
          <ListRow
            href="/account/delete"
            Icon={TrashIcon}
            title={fa ? "حذف حساب کاربری" : "Delete account"}
            body={fa ? "درخواست حذف حساب کاربری" : "Request account deletion"}
            tone="bg-danger-soft text-danger"
          />
        </ListGroup>
      </div>
    </div>
  );
}
