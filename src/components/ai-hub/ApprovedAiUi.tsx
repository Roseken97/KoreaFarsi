import Link from "next/link";
import { approvedAiArt } from "./approved-ai-art";
import "./approved-ai.css";

/** Static, trusted SVGs copied verbatim from the approved design. Never accepts user markup. */
export function ApprovedAiArt({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden="true" className={className ?? "kf-ai-svg"} dangerouslySetInnerHTML={{ __html: approvedAiArt[name] ?? "" }} />;
}

export function AiModeSwitch({ mode, fa }: { mode: "ask" | "writing" | "grammar" | "talk"; fa: boolean }) {
  const links = [
    { mode: "ask", cls: "chat", path: "/ai-hub/chat", label: fa ? "چت" : "Chat" },
    { mode: "writing", cls: "writing", path: "/ai-hub/writing", label: fa ? "رایتینگ" : "Writing" },
    { mode: "grammar", cls: "grammar", path: "/ai-hub/grammar", label: fa ? "گرامر" : "Grammar" },
    { mode: "talk", cls: "talk", path: "/ai-hub/speak", label: fa ? "مکالمه" : "Talk" },
  ] as const;
  return <nav className="kf-mode-switch" aria-label={fa ? "حالت دستیار" : "Assistant modes"}>
    {links.map((l, i) => <Link key={l.mode} href={l.path} className={`kf-mode-chip kf-mode-${l.cls}`} aria-current={mode === l.mode ? "page" : undefined}><ApprovedAiArt name={`mode${i}`} /><span>{l.label}</span></Link>)}
  </nav>;
}

export function AiBack({ href, fa, className = "cv-icon cv-back" }: { href: string; fa: boolean; className?: string }) {
  return <Link href={href} className={className} aria-label={fa ? "بازگشت" : "Back"}><ApprovedAiArt name="cvBack" /></Link>;
}
