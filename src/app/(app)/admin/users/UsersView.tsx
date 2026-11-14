import Link from "next/link";
import { formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { OnlineDot } from "@/components/admin/OnlineDot";
import { USER_STATUSES, type AdminUserRow, type UserStatus } from "@/lib/users/admin";

function matches(u: AdminUserRow, q: string) {
  if (!q) return true;
  return [u.email, u.name, u.licence?.code].some((v) => v?.toLowerCase().includes(q));
}

/** The user panel list: each user is one card with name, email and a tag (licensed or regular), plus "New" for recent signups. Everything else lives on the user's own page. */
export async function UsersView({ all, status, newOnly, query, onlineOnly = false }: { all: AdminUserRow[]; status: UserStatus | null; newOnly: boolean; query: string; onlineOnly?: boolean }) {
  const { m, locale } = await getMessages();
  const t = m.usersAdmin;
  const fa = locale !== "en";
  const users = all
    .filter((u) => (!status || u.status === status) && (!newOnly || u.isNew) && (!onlineOnly || u.online) && matches(u, query.toLowerCase()))
    // Online users first, then newest.
    .sort((a, b) => Number(b.online) - Number(a.online));
  const onlineCount = all.filter((u) => u.online).length;
  const n = (v: number) => formatNumber(v, locale);
  const stats = [
    [t.stats.total, all.length],
    [t.stats.newWeek, all.filter((u) => u.isNew).length],
    [t.stats.awaiting, all.filter((u) => u.status === "awaiting").length],
    [t.stats.licensed, all.filter((u) => u.licence !== null).length],
  ] as const;
  const href = (s: UserStatus | "new" | null) => {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (s === "new") sp.set("new", "1");
    else if (s) sp.set("status", s);
    const qs = sp.toString();
    return qs ? `/admin/users?${qs}` : "/admin/users";
  };
  const activeFilter = newOnly ? "new" : status;

  return (
    <div className="animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t.subtitle}</p>
        </div>
        <a href="/admin/users-csv" className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep">
          {t.export}
        </a>
      </div>

      <Link
        href={onlineOnly ? "/admin/users" : "/admin/users?online=1"}
        aria-current={onlineOnly ? "page" : undefined}
        className={`mt-5 flex items-center gap-3 rounded-card p-4 shadow-soft transition ${onlineOnly ? "bg-[#dcfce7] ring-2 ring-[#22c55e]/50" : "bg-surface hover:shadow-lift"}`}
      >
        <span className="grid size-11 place-items-center rounded-full bg-[#dcfce7]">
          <OnlineDot online size={14} label={fa ? "آنلاین" : "Online"} />
          {onlineCount === 0 && <span className="size-3.5 rounded-full bg-[#cbd5e1]" />}
        </span>
        <span className="flex-1">
          <span className="block font-display text-2xl font-semibold">{n(onlineCount)}</span>
          <span className="block text-[12px] text-ink-soft">{fa ? "کاربر آنلاین (همین حالا در اپ یا سایت)" : "online now (in the app or site)"}</span>
        </span>
        <span className="text-[12px] font-semibold text-teal-deep">{onlineOnly ? (fa ? "نمایش همه" : "Show all") : fa ? "فقط آنلاین‌ها" : "Online only"}</span>
      </Link>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-card bg-surface p-3 text-center shadow-soft">
            <p className="font-display text-2xl font-semibold">{n(value)}</p>
            <p className="mt-0.5 text-[11px] leading-4 text-ink-soft">{label}</p>
          </div>
        ))}
      </div>

      <form method="get" className="mt-5 flex gap-2">
        {activeFilter && activeFilter !== "new" && <input type="hidden" name="status" value={activeFilter} />}
        {newOnly && <input type="hidden" name="new" value="1" />}
        <input name="q" defaultValue={query} placeholder={t.searchPlaceholder} className="min-w-0 flex-1 rounded-field border border-line bg-white px-4 py-2.5 text-sm" />
        <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep">
          {t.search}
        </button>
      </form>

      <nav className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2">
          {[null, "new" as const, ...USER_STATUSES].map((s) => (
            <Link
              key={s ?? "all"}
              href={href(s)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition ${
                s === activeFilter ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft hover:text-ink"
              }`}
            >
              {t.filters[s ?? "all"]}
            </Link>
          ))}
        </div>
      </nav>

      {users.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <ul className="mt-5 flex flex-col gap-3 xl:grid xl:grid-cols-2">
          {users.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`} className="flex items-center justify-between gap-3 rounded-card bg-surface p-4 shadow-soft transition hover:shadow-lift">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    <OnlineDot online={u.online} label={fa ? "آنلاین" : "Online"} />
                    <span className="truncate" dir="auto">
                      {u.name || t.noName}
                    </span>
                  </p>
                  <p className="truncate text-[13px] text-ink-soft" dir="ltr">
                    {u.email}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${u.licence ? "bg-success-soft text-success" : "bg-cream-deep text-ink-soft"}`}>
                    {u.licence ? t.tags.licensed : t.tags.regular}
                  </span>
                  {u.isNew && <span className="rounded-full bg-clay-soft px-2.5 py-1 text-[11px] font-semibold text-clay-deep">{t.tags.new}</span>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
