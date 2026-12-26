import { LogoMark } from "@/components/brand/Logo";

/** Shared mark and wordmark from the approved sign-in and registration layouts. */
export function AuthBrand() {
  return (
    <div className="mb-6 flex flex-col items-center text-center">
      <span className="grid size-[84px] place-items-center rounded-[28px] border border-white bg-white/80 shadow-[0_10px_27px_#59499119] rotate-[-5deg]">
        <span className="rotate-[5deg]"><LogoMark size={68} priority /></span>
      </span>
      <span dir="ltr" className="mt-2 font-display text-[25px] font-semibold text-ink">KoreaFarsi</span>
      <span lang="ko" dir="ltr" className="text-[11px] text-indigo-deep">한국어와 함께</span>
    </div>
  );
}
