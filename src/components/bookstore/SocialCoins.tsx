"use client";

import type { ReactNode } from "react";
import { CONTACT, CONTACT_LINKS } from "@/config/contact";

type Network = "instagram" | "youtube" | "telegram" | "website";

/* White outline glyphs: they sit on the coloured faces, so they don't use the brands' own fills. */
type G = { size?: number };
const Frame = ({ size = 30, children }: G & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const InstagramG = (p: G) => (
  <Frame {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
  </Frame>
);
const YouTubeG = (p: G) => (
  <Frame {...p}>
    <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
    <path d="m10 9.2 4.8 2.8L10 14.8z" fill="currentColor" />
  </Frame>
);
const TelegramG = (p: G) => (
  <Frame {...p}>
    <path d="M21 4 3.8 10.6c-.9.35-.9 1.2 0 1.5l4.3 1.4 1.6 5c.2.6.5.7.9.4l2.3-1.9 4.3 3.2c.7.4 1.2.2 1.4-.7L22 5.2c.2-1-.4-1.4-1-1.2z" />
    <path d="m8.4 13.5 7.8-4.7" />
  </Frame>
);
const GlobeG = (p: G) => (
  <Frame {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5S14.4 18 12 20.5C9.6 18 8.4 15.2 8.4 12S9.6 6 12 3.5z" />
  </Frame>
);

const NETWORKS: { key: Network; Icon: (p: G) => ReactNode; face: string; edge: string; label: string; id: string; href: string }[] = [
  { key: "instagram", Icon: InstagramG, face: "linear-gradient(145deg,#feda75,#fa7e1e 35%,#d62976 65%,#962fbf)", edge: "#8a2a6a", label: "Instagram", id: `@${CONTACT.instagram}`, href: CONTACT_LINKS.instagram(CONTACT.instagram) },
  { key: "youtube", Icon: YouTubeG, face: "linear-gradient(145deg,#ff5a5a,#ff0000 55%,#b00000)", edge: "#7a0000", label: "YouTube", id: `@${CONTACT.youtube}`, href: CONTACT_LINKS.youtube(CONTACT.youtube) },
  { key: "telegram", Icon: TelegramG, face: "linear-gradient(145deg,#6fd3ff,#2aabee 55%,#1a7fc0)", edge: "#14608f", label: "Telegram", id: `@${CONTACT.telegram}`, href: CONTACT_LINKS.telegram(CONTACT.telegram) },
  { key: "website", Icon: GlobeG, face: "linear-gradient(145deg,#c9b4ff,#8b5cf6 55%,#5b3fa8)", edge: "#3d2a78", label: "Website", id: CONTACT.website.replace(/^https?:\/\//, ""), href: CONTACT_LINKS.website(CONTACT.website) },
];

/** Social networks as spinning 3D coins: the logo sits on a front layer, the coin body and back sit behind it, and the ID is printed below. */
export function SocialCoins() {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">
      {NETWORKS.map(({ key, Icon, face, edge, label, id, href }, i) => (
        <li key={key} className="flex justify-center">
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="group flex w-full flex-col items-center gap-2.5">
            <span className="relative block size-[68px] [perspective:400px]">
              <span
                className="relative block size-full animate-[kf-coin_7s_linear_infinite] [transform-style:preserve-3d] transition-transform duration-300 group-hover:[animation-play-state:paused] motion-reduce:animate-none"
                style={{ animationDelay: `${i * -1.6}s` }}
              >
                {/* body: the thickness of the coin */}
                <span className="absolute inset-0 rounded-[22px]" style={{ background: edge, transform: "translateZ(-7px)" }} />
                {/* front and back: the logo on both faces, so the coin never turns blank */}
                {[0, 180].map((turn) => (
                  <span
                    key={turn}
                    className="absolute inset-0 grid place-items-center rounded-[22px] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(0,0,0,0.2)]"
                    style={{ background: face, transform: `rotateY(${turn}deg) translateZ(7px)` }}
                  >
                    <span className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]">
                      <Icon size={30} />
                    </span>
                    <span className="pointer-events-none absolute inset-x-2 top-1.5 h-1/3 rounded-full bg-white/25 blur-[1px]" />
                  </span>
                ))}
              </span>
              {/* floor shadow under the coin */}
              <span className="absolute inset-x-3 -bottom-2 h-2 rounded-full bg-black/20 blur-[3px]" />
            </span>
            <span className="max-w-full truncate text-center text-[12.5px] font-bold text-ink" dir="ltr">
              {id}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
