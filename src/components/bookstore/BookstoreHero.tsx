import { SakuraBranch } from "@/components/brand/SakuraBranch";
import { ArrowForwardIcon } from "@/components/icons";

export function BookstoreHero({ kicker, title, cta, href = "#catalog" }: { kicker: string; title: string; cta: string; href?: string }) {
  return (
    <section
      className="card-grain relative mt-4 overflow-hidden rounded-[20px] bg-[linear-gradient(120deg,#f9dfeb,#e7e4ff)] p-4 text-ink shadow-soft"
    >
      <SakuraBranch className="absolute -end-4 -bottom-6 w-32 opacity-75 rtl:-scale-x-100" />
      <p className="relative text-[10px] font-semibold text-[#ad527e]">{kicker}</p>
      <p className="relative mt-1 max-w-[15rem] font-display text-base leading-snug font-bold">{title}</p>
      <a
        href={href}
        className="relative mt-3 inline-flex items-center gap-2 rounded-xl border border-white bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-ink transition hover:bg-white"
      >
        {cta}
        <ArrowForwardIcon width={16} height={16} />
      </a>
    </section>
  );
}
