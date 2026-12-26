import Link from "next/link";

export type CalendarStripItem = { key: string; label: string; sub?: string; href: string; active: boolean };

/** Horizontally scrollable chip strip shared by the Daily/Weekly/Monthly/Yearly panels — day, week, month or year chips depending on the panel. */
export function CalendarStrip({ items }: { items: CalendarStripItem[] }) {
  const pastels = ["bg-[#fff0e7]", "bg-[#f0eaff]", "bg-[#e6f7f2]", "bg-[#fff1f6]", "bg-[#e9f1ff]", "bg-[#fff5e3]", "bg-[#ecf5f8]"];
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex gap-2">
        {items.map((it, index) => (
          <Link
            key={it.key}
            href={it.href}
            scroll={false}
            className={`flex min-w-14 shrink-0 flex-col items-center gap-0.5 rounded-2xl border px-3 py-2 text-center text-ink shadow-soft transition hover:-translate-y-0.5 ${pastels[index % pastels.length]} ${it.active ? "border-violet/60 ring-2 ring-violet/20" : "border-white/80"}`}
          >
            {it.sub && <span className="text-[11px] font-medium">{it.sub}</span>}
            <span className="text-sm font-bold" dir="ltr">
              {it.label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
