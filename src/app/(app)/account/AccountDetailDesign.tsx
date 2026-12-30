import type { ComponentType, ReactNode, SVGProps } from "react";
import Link from "next/link";
import { ChevronIcon } from "@/components/icons";
import { ApprovedAccountIcon } from "./ApprovedAccountIcon";
import type { accountArt } from "./approvedAccountArt";

export function DetailHero({ art, title, body, tone = "lilac" }: { art: keyof typeof accountArt; title: string; body?: string; tone?: "lilac" | "blue" | "mint" | "gold" | "rose" }) {
  return <div className="kad-hero" data-tone={tone}><ApprovedAccountIcon name={art} className="kad-hero-art" /><div><h2>{title}</h2>{body && <p>{body}</p>}</div></div>;
}

export function DetailIcon({ Icon, tone = "lilac" }: { Icon: ComponentType<SVGProps<SVGSVGElement>>; tone?: string }) {
  return <span className="kad-icon" data-tone={tone} aria-hidden="true"><Icon width={21} height={21} /></span>;
}

export function DetailLink({ Icon, tone, href, title, body }: { Icon: ComponentType<SVGProps<SVGSVGElement>>; tone?: string; href: string; title: string; body?: string }) {
  return <li><Link href={href} className="kad-row"><DetailIcon Icon={Icon} tone={tone}/><span className="kad-row-copy"><strong>{title}</strong>{body && <small>{body}</small>}</span><ChevronIcon width={17} height={17} className="kad-chevron" /></Link></li>;
}

export function DetailGroup({ title, children }: { title?: string; children: ReactNode }) {
  return <section className="kad-section">{title && <h2>{title}</h2>}<ul className="kad-group">{children}</ul></section>;
}

export function DetailEmpty({ art, text }: { art: keyof typeof accountArt; text: string }) {
  return <div className="kad-empty"><ApprovedAccountIcon name={art} className="kad-empty-art"/><p>{text}</p></div>;
}
