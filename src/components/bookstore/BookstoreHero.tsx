import { SakuraBranch } from "@/components/brand/SakuraBranch";
import { ArrowForwardIcon } from "@/components/icons";
import { MESH } from "@/lib/ui/mesh";

export function BookstoreHero({ kicker, title, cta, href = "#catalog" }: { kicker: string; title: string; cta: string; href?: string }) {
  return (
    <section
      style={{ backgroundImage: MESH.violet }}
      className="card-grain relative mt-5 overflow-hidden rounded-card p-6 text-ink shadow-[0_2px_6px_rgb(30_35_64_/_0.08),0_14px_26px_-12px_rgb(118_144_234_/_0.45)]"
    >
      <SakuraBranch className="absolute -end-4 -bottom-6 w-44 opacity-90 rtl:-scale-x-100" />
      <p className="relative text-xs font-semibold tracking-[0.18em] text-ink/70 uppercase">{kicker}</p>
      <p className="relative mt-2 max-w-[15rem] font-display text-2xl leading-snug font-semibold">{title}</p>
      <a
        href={href}
        className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-cream px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-white"
      >
        {cta}
        <ArrowForwardIcon width={16} height={16} />
      </a>
    </section>
  );
}
