import type { Metadata } from "next";
import Link from "next/link";
import { OnlineDot } from "@/components/admin/OnlineDot";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { formatBirthDate } from "@/lib/profile/contact";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { listUsersForAdmin, type AdminUserRow } from "@/lib/users/admin";
import { appAdminAccess } from "../../guard";

export const metadata: Metadata = { title: "Profile details", robots: { index: false } };

type Filter = "all" | "incomplete" | "complete";

const age = (iso: string) => Math.floor((Date.now() - new Date(`${iso}T00:00:00Z`).getTime()) / (365.25 * 24 * 3600 * 1000));
const complete = (u: AdminUserRow) => Boolean(u.name && u.phone && u.birthDate);

/**
 * Admin → Users → Profile details: each user's basic information (name, email, phone, birth date and age),
 * how many profiles are complete, and who still has to fill theirs in.
 */
export default async function ProfileDetailsPage(props: PageProps<"/admin/users/profiles">) {
  const [{ locale }, access, params] = await Promise.all([getMessages(), appAdminAccess("/admin/users/profiles"), props.searchParams]);
  const fa = locale !== "en";
  if (access !== "ok") return <Notice tone="error">{fa ? "دسترسی ندارید." : "No access."}</Notice>;

  const q = (typeof params.q === "string" ? params.q : "").trim().toLowerCase();
  const filter: Filter = params.show === "incomplete" || params.show === "complete" ? params.show : "all";
  const all = await listUsersForAdmin(supabaseAdmin()!);
  const users = all.filter((u) => (filter === "all" || (filter === "complete") === complete(u)) && (!q || [u.name, u.email, u.phone].some((v) => v?.toLowerCase().includes(q))));
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const done = all.filter(complete).length;
  const withPhone = all.filter((u) => u.phone).length;
  const withBirth = all.filter((u) => u.birthDate).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  const href = (show: Filter) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (show !== "all") sp.set("show", show);
    const s = sp.toString();
    return s ? `/admin/users/profiles?${s}` : "/admin/users/profiles";
  };
  const T = fa
    ? { title: "اطلاعات پروفایل کاربران", sub: "اطلاعات پایه‌ای که کاربران موقع ثبت‌نام یا در «ویرایش پروفایل» وارد می‌کنند.", complete: "پروفایل کامل", phone: "با شماره تماس", birth: "با تاریخ تولد", all: "همه", incomplete: "ناقص", done: "کامل", search: "جستجوی نام، ایمیل یا شماره", none: "کاربری پیدا نشد.", missing: "ناقص", ok: "کامل", years: "ساله", csv: "دانلود CSV" }
    : { title: "Profile details", sub: "Basic details users give at signup or in Edit profile.", complete: "Complete profiles", phone: "With phone", birth: "With birth date", all: "All", incomplete: "Incomplete", done: "Complete", search: "Search name, email or phone", none: "No users found.", missing: "Incomplete", ok: "Complete", years: "y/o", csv: "Download CSV" };

  return (
    <div className="animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">{T.title}</h1>
          <p className="mt-1 text-sm text-ink-soft">{T.sub}</p>
        </div>
        <a href="/admin/users-csv" className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep">
          {T.csv}
        </a>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2.5">
        {[
          [T.complete, `${nf.format(done)} / ${nf.format(all.length)}`, `${nf.format(pct)}٪`],
          [T.phone, nf.format(withPhone), null],
          [T.birth, nf.format(withBirth), null],
        ].map(([label, value, extra]) => (
          <div key={label} className="rounded-card bg-surface p-3 shadow-soft">
            <p className="text-[12px] text-ink-soft">{label}</p>
            <p className="mt-1 font-display text-xl font-semibold text-ink">{value}</p>
            {extra && <p className="text-[12px] font-semibold text-teal-deep">{extra}</p>}
          </div>
        ))}
      </div>

      <form className="mt-5 flex gap-2" action="/admin/users/profiles">
        {filter !== "all" && <input type="hidden" name="show" value={filter} />}
        <input name="q" defaultValue={q} placeholder={T.search} className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-violet/50" />
      </form>
      <div className="mt-3 flex gap-2">
        {(["all", "incomplete", "complete"] as const).map((f) => (
          <Link key={f} href={href(f)} aria-current={filter === f ? "page" : undefined} className={`rounded-full px-4 py-1.5 text-sm font-medium ${filter === f ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft"}`}>
            {f === "all" ? T.all : f === "incomplete" ? T.incomplete : T.done}
          </Link>
        ))}
      </div>

      <ul className="mt-4 flex flex-col gap-2.5">
        {users.map((u) => (
          <li key={u.id}>
            <Link href={`/admin/users/${u.id}`} className="block rounded-card bg-surface p-4 shadow-soft transition hover:shadow-lift">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    <OnlineDot online={u.online} label={fa ? "آنلاین" : "Online"} />
                    <span className="truncate">{u.name || <span className="text-ink-faint">—</span>}</span>
                  </p>
                  <p dir="ltr" className="truncate text-start text-[13px] text-ink-soft">
                    {u.email}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${complete(u) ? "bg-teal-mist text-teal-deep" : "bg-coral-soft text-coral"}`}>{complete(u) ? T.ok : T.missing}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                <div>
                  <dt className="text-ink-faint">{fa ? "شماره تماس" : "Phone"}</dt>
                  <dd dir="ltr" className="text-start font-medium text-ink">
                    {u.phone ?? <span className="text-ink-faint">—</span>}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-faint">{fa ? "تاریخ تولد" : "Birth date"}</dt>
                  <dd className="font-medium text-ink">
                    {u.birthDate ? (
                      <>
                        {formatBirthDate(u.birthDate, fa)} <span className="text-ink-faint">({nf.format(age(u.birthDate))} {T.years})</span>
                      </>
                    ) : (
                      <span className="text-ink-faint">—</span>
                    )}
                  </dd>
                </div>
              </dl>
            </Link>
          </li>
        ))}
        {users.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{T.none}</li>}
      </ul>
    </div>
  );
}
