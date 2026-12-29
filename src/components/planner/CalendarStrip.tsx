export type CalendarStripItem = { key: string; label: string; sub?: string; href: string; active: boolean };

/** Horizontally scrollable chip strip shared by the Daily/Weekly/Monthly/Yearly panels — day, week, month or year chips depending on the panel. */
export function CalendarStrip({ items }: { items: CalendarStripItem[] }) {
  return <div className="pl-strip" aria-label="Calendar">
    {items.map(it => <a key={it.key} href={it.href} aria-pressed={it.active} aria-current={it.active ? "date" : undefined} className="pl-day">
      {it.sub && <small>{it.sub}</small>}<b dir="ltr">{it.label}</b>
    </a>)}
  </div>;
}
