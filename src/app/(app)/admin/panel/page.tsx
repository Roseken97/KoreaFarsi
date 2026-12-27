import type { Metadata } from "next";
import type { ComponentType, SVGProps } from "react";
import { DictionaryIcon, BowlIcon, BooksStackIcon, GlobeIcon, HomeIcon, BookmarkIcon, ImageIcon, LanternIcon, MusicIcon, PodcastMicIcon, LayersIcon, LockIcon, MicIcon, PlayIcon, ShieldIcon, ShoppingBagIcon, SparkleIcon, TargetIcon, TicketIcon, WatchIcon } from "@/components/icons";
import { ADMIN_GROUPS, type AdminKey } from "@/components/admin/admin-sections";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ListGroup, ListRow } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { appAdminAccess } from "../guard";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.adminHub.panel.title, robots: { index: false } };
}

const ICONS: Record<AdminKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  products: ShoppingBagIcon,
  courses: BooksStackIcon,
  discounts: TicketIcon,
  practice: TargetIcon,
  vocabulary: DictionaryIcon,
  orders: BookmarkIcon,
  announcements: SparkleIcon,
  onboarding: LayersIcon,
  cardImages: ImageIcon,
  updates: PlayIcon,
  korealife: LanternIcon,
  music: MusicIcon,
  podcasts: PodcastMicIcon,
  food: BowlIcon,
  travel: GlobeIcon,
  culture: LanternIcon,
  life: HomeIcon,
  story: BookmarkIcon,
  aipractice: MicIcon,
  knowledge: LayersIcon,
  aiusage: SparkleIcon,
  aicredits: SparkleIcon,
  tickets: TicketIcon,
  devices: ShieldIcon,
  storage: WatchIcon,
  locks: LockIcon,
};

/** Admin Panel group: links to the existing internal admin pages. */
export default async function AdminPanelPage() {
  const [{ m, locale }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/panel")]);
  const t = m.account.adminHub;

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.panel.title} backHref="/admin" backLabel={t.title} />
      {access === "ok" ? (
        <div className="flex flex-col gap-6">
          {ADMIN_GROUPS.map((g) => (
            <section key={g.key} id={g.key} className="scroll-mt-24">
              <h2 className="mb-2 px-1 text-[13px] font-bold tracking-wide text-ink-soft uppercase">{locale === "en" ? g.label : g.fa}</h2>
              <ListGroup>
                {g.pages.map((p) => (
                  <ListRow key={p.key} href={p.href} Icon={ICONS[p.key]} title={locale === "en" ? p.label : p.fa} />
                ))}
              </ListGroup>
            </section>
          ))}
        </div>
      ) : (
        <Notice tone={access === "forbidden" ? "error" : undefined}>{t[access]}</Notice>
      )}
    </div>
  );
}
