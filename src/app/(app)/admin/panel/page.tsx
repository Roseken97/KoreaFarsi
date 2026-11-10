import type { Metadata } from "next";
import type { ComponentType, SVGProps } from "react";
import { BowlIcon, BooksStackIcon, GlobeIcon, HomeIcon, BookmarkIcon, ImageIcon, LanternIcon, MusicIcon, PodcastMicIcon, LayersIcon, MicIcon, PlayIcon, ShieldIcon, ShoppingBagIcon, SparkleIcon, TicketIcon, WatchIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ListGroup, ListRow } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { appAdminAccess } from "../guard";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.adminHub.panel.title, robots: { index: false } };
}

const ITEMS: { key: "products" | "courses" | "announcements" | "onboarding" | "cardImages" | "koreaLife" | "music" | "podcasts" | "food" | "travel" | "culture" | "life" | "story" | "aiPractice" | "tickets" | "orders" | "knowledge" | "devices" | "updates" | "storage"; href: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { key: "products", href: "/admin/products", Icon: ShoppingBagIcon },
  { key: "courses", href: "/admin/courses", Icon: BooksStackIcon },
  { key: "announcements", href: "/admin/announcements", Icon: SparkleIcon },
  { key: "onboarding", href: "/admin/onboarding", Icon: LayersIcon },
  { key: "cardImages", href: "/admin/card-images", Icon: ImageIcon },
  { key: "koreaLife", href: "/admin/korea-life", Icon: LanternIcon },
  { key: "music", href: "/admin/music", Icon: MusicIcon },
  { key: "podcasts", href: "/admin/podcasts", Icon: PodcastMicIcon },
  { key: "food", href: "/admin/food", Icon: BowlIcon },
  { key: "travel", href: "/admin/travel", Icon: GlobeIcon },
  { key: "culture", href: "/admin/culture", Icon: LanternIcon },
  { key: "life", href: "/admin/life", Icon: HomeIcon },
  { key: "story", href: "/admin/story", Icon: BookmarkIcon },
  { key: "aiPractice", href: "/admin/ai-practice", Icon: MicIcon },
  { key: "tickets", href: "/admin/tickets", Icon: TicketIcon },
  { key: "orders", href: "/admin/orders", Icon: BookmarkIcon },
  { key: "knowledge", href: "/admin/knowledge", Icon: LayersIcon },
  { key: "devices", href: "/admin/devices", Icon: ShieldIcon },
  { key: "updates", href: "/admin/updates", Icon: PlayIcon },
  { key: "storage", href: "/admin/storage", Icon: WatchIcon },
];

/** Admin Panel group: links to the existing internal admin pages. */
export default async function AdminPanelPage() {
  const [{ m }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/panel")]);
  const t = m.account.adminHub;

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.panel.title} backHref="/admin" backLabel={t.title} />
      {access === "ok" ? (
        <ListGroup>
          {ITEMS.map(({ key, href, Icon }) => (
            <ListRow key={key} href={href} Icon={Icon} title={t.panelItems[key]} />
          ))}
        </ListGroup>
      ) : (
        <Notice tone={access === "forbidden" ? "error" : undefined}>{t[access]}</Notice>
      )}
    </div>
  );
}
