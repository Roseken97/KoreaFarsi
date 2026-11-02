import type { ComponentType, SVGProps } from "react";
import {
  BookmarkIcon,
  BooksStackIcon,
  CheckIcon,
  ChatBubbleIcon,
  DownloadIcon,
  FlameIcon,
  GlobeIcon,
  HangulIcon,
  HeadphonesIcon,
  LayersIcon,
  MicIcon,
  PeopleIcon,
  PencilIcon,
  PlayIcon,
  ShieldIcon,
  SparkleIcon,
  StarIcon,
  TargetIcon,
  TrophyIcon,
  VideoIcon,
  WatchIcon,
} from "@/components/icons";
import { parseCourseIntro, type IntroIconKey } from "@/lib/courses/intro";

const ICONS: Record<IntroIconKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  book: BooksStackIcon,
  target: TargetIcon,
  clock: WatchIcon,
  star: StarIcon,
  chat: ChatBubbleIcon,
  mic: MicIcon,
  headphones: HeadphonesIcon,
  globe: GlobeIcon,
  trophy: TrophyIcon,
  layers: LayersIcon,
  spark: SparkleIcon,
  check: CheckIcon,
  people: PeopleIcon,
  video: VideoIcon,
  pencil: PencilIcon,
  hangul: HangulIcon,
  flame: FlameIcon,
  shield: ShieldIcon,
  download: DownloadIcon,
  play: PlayIcon,
  bookmark: BookmarkIcon,
};

/**
 * The course's About text, laid out from the admin's plain-text syntax (lib/courses/intro.ts): line breaks kept,
 * blank lines as gaps, headings, and items with their own icons.
 */
export function CourseIntro({ text }: { text: string | null }) {
  const blocks = parseCourseIntro(text);
  if (blocks.length === 0) return <p className="mt-2 text-sm text-ink-faint">—</p>;

  return (
    <div className="mt-4 flex flex-col gap-5" dir="auto">
      {blocks.map((block, i) => {
        if (block.kind === "heading") {
          return (
            <h3 key={i} className="mt-1 font-display text-base font-semibold text-ink">
              {block.text}
            </h3>
          );
        }
        if (block.kind === "paragraph") {
          return (
            <p key={i} className="text-[15px] leading-8 text-ink-soft">
              {block.lines.map((line, j) => (
                <span key={j}>
                  {j > 0 && <br />}
                  {line}
                </span>
              ))}
            </p>
          );
        }
        const Icon = block.icon ? ICONS[block.icon] : CheckIcon;
        return (
          <div key={i} className="flex items-start gap-3">
            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-teal-mist text-teal-deep">
              <Icon width={18} height={18} />
            </span>
            <p className="m-0 pt-1.5 text-[15px] leading-7 text-ink-soft">{block.text}</p>
          </div>
        );
      })}
    </div>
  );
}
