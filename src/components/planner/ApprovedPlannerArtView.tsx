import { useId } from "react";
import { plannerArt } from "./approvedPlannerArt";

/** Vectors are the approved HTML artwork, not newly designed substitutes. */
export function ApprovedPlannerArt({ name, className }: { name: keyof typeof plannerArt; className?: string }) {
  const instance = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const raw: string = plannerArt[name];
  const scoped = raw.replace(/id="([^"]+)"/g, (_, id: string) => `id="ap-${instance}-${id}"`).replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#ap-${instance}-${id})`);
  return <span aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: scoped }}/>;
}
export function ApprovedPlannerRing({ value }: { value: number }) {
  const id = useId();
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return <div className="pl-ring">
    <svg className="pl-ring-art" viewBox="0 0 112 112" aria-hidden="true">
      <defs><linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ead3fb"/><stop offset=".46" stopColor="#c5a1ef"/><stop offset="1" stopColor="#a27bd6"/></linearGradient>
        <filter id={`${id}-s`} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="1.5" floodColor="#a481ca" floodOpacity=".28"/></filter></defs>
      <circle cx="56" cy="56" r="44" stroke="#e9dfef" strokeWidth="12" fill="none"/>
      <circle cx="56" cy="56" r="44" stroke="#fcf9fe" strokeWidth="7" fill="none"/>
      <circle className="pl-ring-fill" cx="56" cy="56" r="44" stroke={`url(#${id}-g)`} strokeWidth="12" strokeLinecap="round" fill="none" pathLength="100" strokeDasharray="100" strokeDashoffset={100-pct} transform="rotate(-90 56 56)" filter={`url(#${id}-s)`}/>
    </svg>
    <span dir="ltr">{pct}%</span>
  </div>;
}
