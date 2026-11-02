/**
 * Course intro text, written in the admin as plain text:
 *
 *   Plain lines stay as they are, line breaks included. A blank line makes a gap.
 *   ## Heading                  a section heading
 *   - book: text                an item with the icon named before the colon
 *   - text                      an item with the default icon
 *
 * Icon names are listed in ICON_KEYS; anything else before a colon is ordinary text.
 */
export const ICON_KEYS = [
  "book",
  "target",
  "clock",
  "star",
  "chat",
  "mic",
  "headphones",
  "globe",
  "trophy",
  "layers",
  "spark",
  "check",
  "people",
  "video",
  "pencil",
  "hangul",
  "flame",
  "shield",
  "download",
  "play",
  "bookmark",
] as const;
export type IntroIconKey = (typeof ICON_KEYS)[number];

export type IntroBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; lines: string[] }
  | { kind: "item"; icon: IntroIconKey | null; text: string };

const isIconKey = (k: string): k is IntroIconKey => (ICON_KEYS as readonly string[]).includes(k);

/** Splits the admin's intro text into blocks. Empty input gives no blocks. */
export function parseCourseIntro(text: string | null | undefined): IntroBlock[] {
  const blocks: IntroBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", lines: paragraph });
    paragraph = [];
  };

  for (const raw of (text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith("## ")) {
      flush();
      blocks.push({ kind: "heading", text: line.slice(3).trim() });
      continue;
    }
    if (line.startsWith("- ")) {
      flush();
      const body = line.slice(2).trim();
      const colon = body.indexOf(":");
      const key = colon > 0 ? body.slice(0, colon).trim().toLowerCase() : "";
      if (isIconKey(key)) {
        blocks.push({ kind: "item", icon: key, text: body.slice(colon + 1).trim() });
      } else {
        blocks.push({ kind: "item", icon: null, text: body });
      }
      continue;
    }
    paragraph.push(line);
  }
  flush();
  return blocks;
}
