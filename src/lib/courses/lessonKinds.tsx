import type { ComponentType, SVGProps } from "react";
import { CheckCircleIcon, HeadphonesIcon, LayersIcon, LibraryIcon, MicIcon, PencilIcon, PlayIcon, ReviewIcon, TagIcon, TargetIcon, VideoIcon, PodcastMicIcon } from "@/components/icons";
import type { LessonKind } from "./types";

export const LESSON_KINDS: LessonKind[] = ["lesson", "video", "vocabulary", "grammar", "listening", "reading", "writing", "speaking", "pronunciation", "practice", "quiz", "review"];

/**
 * The color families a lesson card can wear. `gradient` paints the card's badge (with `bg-linear-to-br`),
 * `solid` its progress segments and timeline dot, `ring` the timeline ring, `text` the type label.
 */
export const LESSON_TONES = {
  lavender: { gradient: "from-indigo/45 to-indigo", solid: "bg-indigo", ring: "border-indigo", text: "text-indigo-deep" },
  mint: { gradient: "from-sage to-teal", solid: "bg-teal", ring: "border-teal", text: "text-teal-deep" },
  amber: { gradient: "from-yellow/50 to-yellow", solid: "bg-yellow", ring: "border-yellow", text: "text-yellow-deep" },
  rose: { gradient: "from-clay/45 to-clay", solid: "bg-clay", ring: "border-clay", text: "text-clay-deep" },
  sky: { gradient: "from-sky/45 to-sky", solid: "bg-sky", ring: "border-sky", text: "text-sky-deep" },
  celadon: { gradient: "from-violet/45 to-violet", solid: "bg-violet", ring: "border-violet", text: "text-violet" },
  coral: { gradient: "from-coral/45 to-coral", solid: "bg-coral", ring: "border-coral", text: "text-coral-deep" },
  ember: { gradient: "from-coral/60 to-coral-deep", solid: "bg-coral-deep", ring: "border-coral-deep", text: "text-coral-deep" },
  blush: { gradient: "from-blush/40 to-blush", solid: "bg-blush", ring: "border-blush", text: "text-blush" },
  gold: { gradient: "from-gold/50 to-gold", solid: "bg-gold", ring: "border-gold", text: "text-gold-deep" },
  bronze: { gradient: "from-gold to-gold-deep", solid: "bg-gold-deep", ring: "border-gold-deep", text: "text-gold-deep" },
  ink: { gradient: "from-ink/55 to-ink", solid: "bg-ink", ring: "border-ink", text: "text-ink" },
} as const;

export type LessonTone = (typeof LESSON_TONES)[keyof typeof LESSON_TONES];

/** Cards without a lesson type take these in turn, so neighbouring lessons never share a color. */
export const LESSON_TONE_CYCLE: LessonTone[] = [LESSON_TONES.lavender, LESSON_TONES.mint, LESSON_TONES.amber, LESSON_TONES.rose, LESSON_TONES.sky];

/** One icon and one color per kind of lesson, shared by every course, so a learner can tell a quiz from a listening lesson at a glance. */
export const LESSON_KIND_STYLES: Record<LessonKind, { icon: ComponentType<SVGProps<SVGSVGElement>>; tone: LessonTone }> = {
  lesson: { icon: PlayIcon, tone: LESSON_TONES.celadon },
  video: { icon: VideoIcon, tone: LESSON_TONES.ember },
  vocabulary: { icon: TagIcon, tone: LESSON_TONES.gold },
  grammar: { icon: LayersIcon, tone: LESSON_TONES.lavender },
  listening: { icon: HeadphonesIcon, tone: LESSON_TONES.sky },
  reading: { icon: LibraryIcon, tone: LESSON_TONES.mint },
  writing: { icon: PencilIcon, tone: LESSON_TONES.rose },
  speaking: { icon: MicIcon, tone: LESSON_TONES.coral },
  pronunciation: { icon: PodcastMicIcon, tone: LESSON_TONES.blush },
  practice: { icon: TargetIcon, tone: LESSON_TONES.amber },
  quiz: { icon: CheckCircleIcon, tone: LESSON_TONES.ink },
  review: { icon: ReviewIcon, tone: LESSON_TONES.bronze },
};

export function isLessonKind(value: unknown): value is LessonKind {
  return typeof value === "string" && (LESSON_KINDS as string[]).includes(value);
}
