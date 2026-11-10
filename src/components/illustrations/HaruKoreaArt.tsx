import { useId } from "react";
import { BLUSH, CREAM_SHADE, Defs, type IllustrationProps, KR_FONT, LAVENDER, MINT, NAVY, PERIWINKLE, SAND, Sparkle } from "./kit";

/**
 * Soft-3D art for the HaruKorea section cards (same kit and 200×130 frame as the Home cards),
 * shown when no photo is uploaded for the card in Admin → Card photos.
 */

/** Culture: a folding fan (buchae) with a taegeuk swirl, beside a knotted norigae tassel. */
export function CultureArt(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 130" fill="none" direction="ltr" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="100" cy="70" rx="80" ry="56" fill={`url(#${id}-glow)`} />
      <ellipse cx="96" cy="120" rx="52" ry="4.5" fill={NAVY} opacity="0.08" />
      {/* fan */}
      <path d="M96 112 30 58a70 70 0 0 1 132 0Z" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
      {[34, 52, 70, 90, 110, 128, 146].map((deg) => {
        const r = (deg * Math.PI) / 180;
        return <path key={deg} d={`M96 112 ${(96 + 66 * Math.cos(r)).toFixed(1)} ${(81.3 - 66 * Math.sin(r)).toFixed(1)}`} stroke={CREAM_SHADE} strokeWidth="2" strokeLinecap="round" />;
      })}
      <path d="M46 56a58 58 0 0 1 100 0" stroke={BLUSH} strokeWidth="7" strokeLinecap="round" opacity="0.85" />
      {/* taegeuk */}
      <circle cx="96" cy="74" r="15" fill={PERIWINKLE} />
      <path d="M81 74a15 15 0 0 1 30 0 7.5 7.5 0 0 1-15 0 7.5 7.5 0 0 0-15 0Z" fill={BLUSH} />
      <circle cx="96" cy="112" r="5" fill={NAVY} opacity="0.8" />
      {/* norigae */}
      <g>
        <path d="M172 18v18" stroke={NAVY} strokeWidth="2" opacity="0.6" />
        <rect x="163" y="36" width="18" height="18" rx="5" transform="rotate(45 172 45)" fill={LAVENDER} />
        <path d="M166 60h12l-2 40h-8Z" fill={BLUSH} />
        <path d="M169 64v32M172 64v34M175 64v32" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.6" />
      </g>
      <Sparkle x={24} y={30} s={0.8} />
      <Sparkle x={150} y={16} s={0.55} />
    </svg>
  );
}

/** Travel: a suitcase with stickers, a paper plane and a map pin. */
export function TravelArt(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 130" fill="none" direction="ltr" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="100" cy="70" rx="80" ry="56" fill={`url(#${id}-glow)`} />
      <ellipse cx="88" cy="120" rx="46" ry="4.5" fill={NAVY} opacity="0.08" />
      <path d="M22 40c30-14 60-6 84 2" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="4 6" strokeLinecap="round" opacity="0.8" />
      {/* suitcase */}
      <path d="M74 44v-8a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v8" stroke={NAVY} strokeWidth="4" opacity="0.75" />
      <rect x="50" y="44" width="76" height="70" rx="14" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" />
      <rect x="50" y="44" width="76" height="20" rx="14" fill={`url(#${id}-gloss)`} />
      <rect x="66" y="44" width="7" height="70" fill={SAND} />
      <rect x="103" y="44" width="7" height="70" fill={SAND} />
      <circle cx="88" cy="88" r="11" fill={BLUSH} />
      <text x="88" y="92.5" textAnchor="middle" fontSize="11" fontWeight="800" fill={NAVY} fontFamily={KR_FONT}>
        서울
      </text>
      <rect x="56" y="98" width="10" height="7" rx="2" fill={MINT} transform="rotate(-12 61 101)" />
      <circle cx="62" cy="116" r="4" fill={NAVY} opacity="0.7" />
      <circle cx="114" cy="116" r="4" fill={NAVY} opacity="0.7" />
      {/* pin */}
      <path d="M156 92c-14-16-18-24-18-32a18 18 0 0 1 36 0c0 8-4 16-18 32Z" fill={PERIWINKLE} stroke="#FFFFFF" strokeWidth="3" />
      <circle cx="156" cy="60" r="7" fill="#FFFFFF" />
      <ellipse cx="156" cy="96" rx="12" ry="3" fill={NAVY} opacity="0.1" />
      {/* plane */}
      <path d="M108 24l40-12-14 34-8-12Z" fill="#FFFFFF" />
      <path d="M126 34l22-22-14 34Z" fill={LAVENDER} />
      <Sparkle x={30} y={98} s={0.7} />
      <Sparkle x={182} y={30} s={0.6} />
    </svg>
  );
}

/** Food: a bowl of bibimbap with toppings, chopsticks and a cup of tea. */
export function FoodArt(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 130" fill="none" direction="ltr" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="100" cy="70" rx="80" ry="56" fill={`url(#${id}-glow)`} />
      <ellipse cx="92" cy="120" rx="58" ry="5" fill={NAVY} opacity="0.08" />
      {/* steam */}
      <path d="M74 30c-6-8 6-12 0-20M96 26c-6-8 6-12 0-20M118 30c-6-8 6-12 0-20" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      {/* toppings */}
      <ellipse cx="96" cy="60" rx="54" ry="14" fill={SAND} />
      <path d="M58 58c6-6 14-6 20 0-6 4-14 4-20 0Z" fill={MINT} />
      <path d="M110 54c8-4 16-2 22 4-8 3-16 2-22-4Z" fill={BLUSH} />
      <path d="M80 64h20M84 68h14" stroke={NAVY} strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      <circle cx="98" cy="56" r="9" fill="#FFFFFF" />
      <circle cx="98" cy="56" r="4.5" fill="#F7C25C" />
      {/* bowl */}
      <path d="M40 62h112c0 30-22 52-56 52S40 92 40 62Z" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" />
      <path d="M48 72h96" stroke={PERIWINKLE} strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      <path d="M58 84c10 4 66 4 76 0" stroke={LAVENDER} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      {/* chopsticks */}
      <path d="M150 20l-26 44M162 24l-30 42" stroke={NAVY} strokeWidth="4" strokeLinecap="round" opacity="0.75" />
      {/* tea */}
      <rect x="160" y="82" width="26" height="30" rx="8" fill={MINT} stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="160" y="82" width="26" height="9" rx="4.5" fill={`url(#${id}-gloss)`} />
      <Sparkle x={26} y={36} s={0.75} />
      <Sparkle x={182} y={56} s={0.5} />
    </svg>
  );
}

/** Everyday life: a phone with a chat bubble, a T-money style card and a coffee cup. */
export function LifeArt(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 130" fill="none" direction="ltr" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="100" cy="70" rx="80" ry="56" fill={`url(#${id}-glow)`} />
      <ellipse cx="100" cy="121" rx="60" ry="4.5" fill={NAVY} opacity="0.08" />
      {/* card */}
      <g transform="rotate(-14 52 86)">
        <rect x="22" y="66" width="62" height="40" rx="8" fill={PERIWINKLE} stroke="#FFFFFF" strokeWidth="2.5" />
        <rect x="30" y="74" width="14" height="10" rx="2.5" fill={SAND} />
        <rect x="30" y="92" width="34" height="4" rx="2" fill="#FFFFFF" opacity="0.75" />
      </g>
      {/* phone */}
      <rect x="76" y="16" width="52" height="98" rx="14" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" />
      <rect x="82" y="26" width="40" height="78" rx="8" fill={LAVENDER} opacity="0.55" />
      <rect x="94" y="20" width="16" height="3" rx="1.5" fill={NAVY} opacity="0.3" />
      <path d="M86 36h22a6 6 0 0 1 6 6v6a6 6 0 0 1-6 6h-14l-6 5v-5h-2a6 6 0 0 1-6-6v-6a6 6 0 0 1 6-6Z" fill="#FFFFFF" />
      <text x="98" y="49" textAnchor="middle" fontSize="10" fontWeight="800" fill={NAVY} fontFamily={KR_FONT}>
        안녕!
      </text>
      <path d="M118 64h-20a6 6 0 0 0-6 6v4a6 6 0 0 0 6 6h14l6 4v-4a6 6 0 0 0 0-16Z" fill={BLUSH} />
      <rect x="98" y="70" width="14" height="4" rx="2" fill="#FFFFFF" opacity="0.8" />
      {/* coffee */}
      <path d="M144 70h32l-4 42a6 6 0 0 1-6 5h-12a6 6 0 0 1-6-5Z" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="140" y="62" width="40" height="10" rx="5" fill={NAVY} opacity="0.8" />
      <rect x="146" y="84" width="28" height="14" fill={SAND} />
      <path d="M160 62V44" stroke={BLUSH} strokeWidth="4" strokeLinecap="round" />
      <Sparkle x={30} y={30} s={0.8} />
      <Sparkle x={182} y={30} s={0.55} />
    </svg>
  );
}

/** Music: big headphones around a vinyl record, with floating notes. */
export function MusicArt(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 130" fill="none" direction="ltr" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="100" cy="70" rx="80" ry="56" fill={`url(#${id}-glow)`} />
      <ellipse cx="100" cy="121" rx="56" ry="4.5" fill={NAVY} opacity="0.08" />
      {/* vinyl */}
      <circle cx="100" cy="76" r="34" fill={NAVY} opacity="0.85" />
      <circle cx="100" cy="76" r="26" stroke="#FFFFFF" strokeWidth="1" opacity="0.18" />
      <circle cx="100" cy="76" r="19" stroke="#FFFFFF" strokeWidth="1" opacity="0.18" />
      <circle cx="100" cy="76" r="11" fill={BLUSH} />
      <circle cx="100" cy="76" r="3" fill="#FFFFFF" />
      <path d="M78 58a30 30 0 0 1 16-10" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      {/* headphones */}
      <path d="M50 78V64a50 50 0 0 1 100 0v14" stroke={`url(#${id}-body)`} strokeWidth="10" strokeLinecap="round" />
      <path d="M50 66a50 50 0 0 1 100 0" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      <rect x="36" y="66" width="26" height="44" rx="13" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" />
      <rect x="44" y="74" width="10" height="28" rx="5" fill={PERIWINKLE} />
      <rect x="138" y="66" width="26" height="44" rx="13" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" />
      <rect x="146" y="74" width="10" height="28" rx="5" fill={PERIWINKLE} />
      {/* notes */}
      <path d="M174 22v22a5 5 0 1 1-3-4.6V28l10-3v15a5 5 0 1 1-3-4.6V22Z" fill={LAVENDER} />
      <path d="M22 30v16a4.5 4.5 0 1 1-2.6-4V30Z" fill={MINT} />
      <Sparkle x={34} y={110} s={0.6} />
      <Sparkle x={124} y={18} s={0.7} />
    </svg>
  );
}

/** Podcast: a studio microphone on a stand with sound waves and an "on air" tag. */
export function PodcastArt(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 130" fill="none" direction="ltr" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="100" cy="70" rx="80" ry="56" fill={`url(#${id}-glow)`} />
      <ellipse cx="100" cy="121" rx="40" ry="4.5" fill={NAVY} opacity="0.08" />
      {/* waves */}
      <path d="M56 46a52 52 0 0 0 0 52M144 46a52 52 0 0 1 0 52" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      <path d="M40 34a72 72 0 0 0 0 76M160 34a72 72 0 0 1 0 76" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
      {/* stand */}
      <path d="M100 96v18M80 118h40" stroke={NAVY} strokeWidth="5" strokeLinecap="round" opacity="0.75" />
      <path d="M74 66a26 26 0 0 0 52 0" stroke={NAVY} strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      {/* mic */}
      <rect x="80" y="14" width="40" height="72" rx="20" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" />
      <rect x="80" y="14" width="40" height="22" rx="11" fill={`url(#${id}-gloss)`} />
      {[30, 40, 50, 60].map((y) => (
        <path key={y} d={`M88 ${y}h24`} stroke={CREAM_SHADE} strokeWidth="2.5" strokeLinecap="round" />
      ))}
      <rect x="80" y="64" width="40" height="8" fill={BLUSH} />
      {/* on air */}
      <rect x="138" y="14" width="46" height="18" rx="9" fill={BLUSH} stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="148" cy="23" r="3" fill="#FFFFFF" />
      <rect x="155" y="20.5" width="22" height="5" rx="2.5" fill="#FFFFFF" opacity="0.85" />
      <Sparkle x={26} y={22} s={0.7} fill={LAVENDER} />
      <Sparkle x={176} y={106} s={0.6} />
    </svg>
  );
}

/** Korea Story: an open storybook with a hanok roof and a moon rising out of its pages. */
export function StoryArt(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 130" fill="none" direction="ltr" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="100" cy="70" rx="80" ry="56" fill={`url(#${id}-glow)`} />
      <ellipse cx="100" cy="122" rx="66" ry="4.5" fill={NAVY} opacity="0.08" />
      {/* moon and stars */}
      <circle cx="132" cy="30" r="13" fill={SAND} />
      <circle cx="126" cy="26" r="11" fill="#FFFFFF" opacity="0.35" />
      {/* roof out of the book */}
      <path d="M58 70c12 1 20-9 40-14 20 5 28 15 40 14-3 5-10 7-15 7H73c-5 0-12-2-15-7Z" fill={NAVY} opacity="0.85" />
      <rect x="70" y="76" width="58" height="18" rx="3" fill={`url(#${id}-body)`} />
      <rect x="92" y="80" width="14" height="14" rx="2" fill={BLUSH} />
      {/* book */}
      <path d="M100 96c-18-10-44-12-70-6v24c26-6 52-4 70 6Z" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
      <path d="M100 96c18-10 44-12 70-6v24c-26-6-52-4-70 6Z" fill={`url(#${id}-body)`} stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 100c18-3 36-2 50 3M40 108c18-3 36-2 50 3M110 103c14-5 32-6 50-3M110 111c14-5 32-6 50-3" stroke={CREAM_SHADE} strokeWidth="2" strokeLinecap="round" />
      <path d="M100 96v24" stroke={LAVENDER} strokeWidth="3" />
      {/* bookmark */}
      <path d="M150 88v26l6-5 6 5V88" fill={PERIWINKLE} />
      <text x="54" y="44" fontSize="16" fontWeight="800" fill={MINT} fontFamily={KR_FONT} opacity="0.95">
        옛날
      </text>
      <Sparkle x={164} y={50} s={0.6} />
      <Sparkle x={38} y={62} s={0.5} />
      <Sparkle x={176} y={24} s={0.45} />
    </svg>
  );
}
