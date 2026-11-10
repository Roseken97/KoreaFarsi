import Link from "next/link";

const TABS = [
  { key: "products", href: "/admin/products", label: "Products" },
  { key: "courses", href: "/admin/courses", label: "Courses" },
  { key: "announcements", href: "/admin/announcements", label: "Announcements" },
  { key: "onboarding", href: "/admin/onboarding", label: "Onboarding" },
  { key: "cardImages", href: "/admin/card-images", label: "Card photos" },
  { key: "korealife", href: "/admin/korea-life", label: "HaruKorea" },
  { key: "music", href: "/admin/music", label: "Music" },
  { key: "podcasts", href: "/admin/podcasts", label: "Podcasts" },
  { key: "food", href: "/admin/food", label: "Food" },
  { key: "travel", href: "/admin/travel", label: "Travel" },
  { key: "culture", href: "/admin/culture", label: "Culture" },
  { key: "life", href: "/admin/life", label: "Life" },
  { key: "story", href: "/admin/story", label: "Story" },
  { key: "aipractice", href: "/admin/ai-practice", label: "AI practice" },
  { key: "tickets", href: "/admin/tickets", label: "Tickets" },
  { key: "orders", href: "/admin/orders", label: "Orders" },
  { key: "knowledge", href: "/admin/knowledge", label: "Knowledge base" },
  { key: "devices", href: "/admin/devices", label: "Licences" },
  { key: "updates", href: "/admin/updates", label: "Updates" },
  { key: "storage", href: "/admin/storage", label: "Storage" },
] as const;

/** Simple tab strip between the two internal admin pages. English-only (admin tool, not learner-facing). */
export function AdminNav({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <nav data-section-nav className="-mx-4 mb-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-2">
        <Link href="/admin/panel" className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium whitespace-nowrap text-ink-soft transition hover:text-ink">
          All admin pages
        </Link>
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition ${
              tab.key === active ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
