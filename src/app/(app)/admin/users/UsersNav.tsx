"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";

/** The user-control section's own navigation (it no longer shares the admin panel's tab strip). */
export function UsersNav() {
  const { m } = useI18n();
  const t = m.usersAdmin.nav;
  const pathname = usePathname();
  const inQueue = pathname.startsWith("/admin/users/queue");
  const inLicences = pathname.startsWith("/admin/users/licences");
  const inProfiles = pathname.startsWith("/admin/users/profiles");
  const tabs = [
    { href: "/admin/users", label: t.users, active: !inQueue && !inLicences && !inProfiles },
    { href: "/admin/users/profiles", label: t.profiles, active: inProfiles },
    { href: "/admin/users/licences", label: t.licences, active: inLicences },
    { href: "/admin/users/queue", label: t.queue, active: inQueue },
  ];
  return (
    <nav data-section-nav className="-mx-4 mb-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden" aria-label={m.usersAdmin.title}>
      <div className="flex w-max gap-2">
        <Link href="/admin" className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium whitespace-nowrap text-ink-soft transition hover:text-ink">
          {t.admin}
        </Link>
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition ${tab.active ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft hover:text-ink"}`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
