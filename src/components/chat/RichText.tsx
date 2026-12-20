import { Fragment, type ReactNode } from "react";
import { CheckDot, InfoI } from "./chat-icons";

/**
 * Minimal, safe Markdown subset for chat answers: paragraphs, bullet and numbered lists, **bold**, and "#" headings
 * rendered as bold lines. Everything is rendered as React text (no HTML injection).
 *
 * The "card" variant lays an answer out like the chat reference: the list sits in its own white card with purple
 * check marks, and a line that starts with "نکته:" / "Note:" becomes a lavender note box with an info icon.
 */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    const link = part.match(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (link) {
      try {
        const url = new URL(link[2]);
        if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
          return <a key={i} href={url.href} target="_blank" rel="noopener noreferrer" className="text-[#6941c6] underline break-words">{link[1]}</a>;
        }
      } catch { /* Render invalid links as text. */ }
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

const NOTE = /^\s*(?:💡|ℹ️)?\s*\**\s*(نکته|توجه|یادآوری|Note|Tip)\s*\**\s*[:：]\s*\**\s*(.*)$/i;

export function RichText({ text, variant = "plain" }: { text: string; variant?: "plain" | "card" }) {
  const card = variant === "card";
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (!list) return;
    const { ordered, items } = list;
    if (card) {
      blocks.push(
        <ul key={blocks.length} className="my-3 space-y-3 rounded-[20px] bg-white px-4 py-3.5 ring-1 ring-[#efeaf8] shadow-[0_6px_18px_-14px_rgba(76,45,160,0.35)]">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              {ordered ? (
                <span className="mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full bg-[#8b5cf6] text-[12px] font-bold text-white">{i + 1}</span>
              ) : (
                <span className="mt-1 shrink-0">
                  <CheckDot size={21} />
                </span>
              )}
              <span className="min-w-0 flex-1">{inline(item)}</span>
            </li>
          ))}
        </ul>,
      );
    } else {
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        <Tag key={blocks.length} className={`my-1.5 space-y-1 ps-5 ${ordered ? "list-decimal" : "list-disc"}`}>
          {items.map((item, i) => (
            <li key={i}>{inline(item)}</li>
          ))}
        </Tag>,
      );
    }
    list = null;
  };

  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
      continue;
    }
    flush();
    if (!line.trim()) continue;
    const note = card ? line.match(NOTE) : null;
    if (note) {
      blocks.push(
        <div key={blocks.length} className="my-3 rounded-[20px] bg-[#f1ebfd] px-4 py-3.5">
          <p className="flex items-center gap-2 font-bold text-[#1e1b4b]">
            <span className="text-[#8b5cf6]">
              <InfoI size={21} />
            </span>
            {note[1]}:
          </p>
          {note[2] && <p className="mt-1 text-[14px] leading-7 text-[#4b4866]">{inline(note[2].replace(/\*\*$/, ""))}</p>}
        </div>,
      );
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    blocks.push(
      <p key={blocks.length} className={heading ? "mt-2 font-semibold" : card ? "my-1 font-medium" : "my-1"}>
        {inline(heading ? heading[1] : line)}
      </p>,
    );
  }
  flush();
  return <>{blocks}</>;
}
