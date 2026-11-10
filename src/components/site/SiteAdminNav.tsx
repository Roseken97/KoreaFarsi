"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronIcon } from "@/components/icons";
import { useI18n } from "@/lib/i18n/client";

type NavItem = { href: string; label: string };
type NavGroup = { title: string; items: NavItem[] };

/** The admin sections in the order an admin works through them; labels come from the same copy as the app's admin hub. */
function useGroups(): NavGroup[] {
  const { m } = useI18n();
  const hub = m.account.adminHub;
  const p = hub.panelItems;
  return [
    {
      title: "",
      items: [
        { href: "/admin", label: hub.title },
        { href: "/admin/app", label: hub.appAdmin.title },
      ],
    },
    {
      title: hub.users.title,
      items: [
        { href: "/admin/users", label: m.usersAdmin.nav.users },
        { href: "/admin/users/licences", label: m.usersAdmin.nav.licences },
        { href: "/admin/users/queue", label: m.usersAdmin.nav.queue },
      ],
    },
    {
      title: hub.panel.title,
      items: [
        { href: "/admin/products", label: p.products },
        { href: "/admin/courses", label: p.courses },
        { href: "/admin/orders", label: p.orders },
        { href: "/admin/tickets", label: p.tickets },
        { href: "/admin/announcements", label: p.announcements },
        { href: "/admin/onboarding", label: p.onboarding },
        { href: "/admin/card-images", label: p.cardImages },
        { href: "/admin/korea-life", label: p.koreaLife },
        { href: "/admin/music", label: p.music },
        { href: "/admin/podcasts", label: p.podcasts },
        { href: "/admin/food", label: p.food },
        { href: "/admin/travel", label: p.travel },
        { href: "/admin/culture", label: p.culture },
        { href: "/admin/life", label: p.life },
        { href: "/admin/story", label: p.story },
        { href: "/admin/ai-practice", label: p.aiPractice },
        { href: "/admin/knowledge", label: p.knowledge },
        { href: "/admin/devices", label: m.usersAdmin.nav.devicesAdmin },
        { href: "/admin/updates", label: p.updates },
      ],
    },
  ];
}

/** The item for this page: the longest href that is the path itself or a parent of it (/admin/users/licences beats /admin/users). */
function activeHref(pathname: string, groups: NavGroup[]) {
  let best = "";
  for (const { href } of groups.flatMap((g) => g.items)) {
    if ((pathname === href || pathname.startsWith(`${href}/`)) && href.length > best.length) best = href;
  }
  return best;
}

function Links({ groups, active }: { groups: NavGroup[]; active: string }) {
  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g.title || g.items[0].href}>
          {g.title && <p className="m-0 mb-1.5 px-3 text-[12px] font-bold tracking-wide text-[#A99FC4]">{g.title}</p>}
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {g.items.map((it) => (
              <li key={it.href}>
                <Link
                  href={it.href}
                  aria-current={it.href === active ? "page" : undefined}
                  className={`block rounded-xl px-3 py-2 text-[14px] leading-6 transition ${it.href === active ? "bg-white/[0.12] font-bold text-white" : "text-[#E4DAF7] hover:bg-white/[0.06] hover:text-white"}`}
                >
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Admin navigation on the website host: a sticky sidebar on desktop, and on smaller screens a collapsible
 * menu above the page. It replaces the app's per-section tab strips there (hidden via [data-section-nav]).
 */
export function SiteAdminNav() {
  const { m } = useI18n();
  const pathname = usePathname();
  const groups = useGroups();
  const active = activeHref(pathname, groups);
  const current = groups.flatMap((g) => g.items).find((it) => it.href === active)?.label ?? m.account.adminHub.title;
  const account = (
    <Link href="/my-account" className="mt-5 block rounded-xl border border-white/10 px-3 py-2 text-center text-[13px] font-bold text-[#6FF3EE] hover:bg-white/[0.06]">
      {m.homepage.menu.account}
    </Link>
  );

  return (
    <>
      <aside className="sticky top-6 hidden w-64 shrink-0 self-start rounded-[24px] border border-white/10 bg-white/[0.04] p-3 backdrop-blur-md lg:block" aria-label={m.account.adminHub.title}>
        <Links groups={groups} active={active} />
        {account}
      </aside>
      <details className="group mb-4 rounded-[20px] border border-white/10 bg-white/[0.04] backdrop-blur-md lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[15px] font-bold text-white [&::-webkit-details-marker]:hidden">
          <span>
            <span className="text-[12px] font-bold text-[#A99FC4]">{m.account.adminHub.title} · </span>
            {current}
          </span>
          <ChevronIcon width={16} height={16} className="rotate-90 transition group-open:-rotate-90" />
        </summary>
        <div className="border-t border-white/10 p-3">
          <Links groups={groups} active={active} />
          {account}
        </div>
      </details>
    </>
  );
}
