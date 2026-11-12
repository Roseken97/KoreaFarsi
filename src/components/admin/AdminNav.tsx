import Link from "next/link";
import { findAdminPage, type AdminKey } from "./admin-sections";

/**
 * Where this admin page sits (Admin panel › group › page) and the other pages of the same group as tabs,
 * instead of one long strip of every page. English-only (admin tool, not learner-facing).
 */
export function AdminNav({ active }: { active: AdminKey }) {
  const found = findAdminPage(active);
  return (
    <nav data-section-nav className="mb-6 flex flex-col gap-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-soft">
        <li>
          <Link href="/admin/panel" className="font-medium hover:text-ink">
            Admin panel
          </Link>
        </li>
        {found && (
          <>
            <li aria-hidden="true">›</li>
            <li>
              <Link href={`/admin/panel#${found.group.key}`} className="font-medium hover:text-ink">
                {found.group.label}
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li className="font-semibold text-ink" aria-current="page">
              {found.page.label}
            </li>
          </>
        )}
      </ol>
      {found && found.group.pages.length > 1 && (
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max gap-2">
            {found.group.pages.map((p) => (
              <Link
                key={p.key}
                href={p.href}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition ${
                  p.key === active ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft hover:text-ink"
                }`}
              >
                {p.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
