import type { ComponentType, SVGProps } from "react";
import { CheckCircleIcon, HeadphonesIcon, LayersIcon, LibraryIcon, MicIcon, PencilIcon, PlayIcon, ReviewIcon, TagIcon, TargetIcon, VideoIcon, PodcastMicIcon } from "@/components/icons";
import type { LessonKind } from "./types";

export const LESSON_KINDS: LessonKind[] = ["lesson", "video", "vocabulary", "grammar", "listening", "reading", "writing", "speaking", "pronunciation", "practice", "quiz", "review"];

/**
 * One icon and one color per kind of lesson, shared by every course, so a learner can tell a quiz from
 * a listening lesson at a glance. `badge` fills the card's badge, `bar` lights its progress segments.
 */
export const LESSON_KIND_STYLES: Record<LessonKind, { icon: ComponentType<SVGProps<SVGSVGElement>>; badge: string; text: string }> = {
  lesson: { icon: PlayIcon, badge: "bg-violet", text: "text-violet" },
  video: { icon: VideoIcon, badge: "bg-coral-deep", text: "text-coral-deep" },
  vocabulary: { icon: TagIcon, badge: "bg-gold", text: "text-gold-deep" },
  grammar: { icon: LayersIcon, badge: "bg-indigo", text: "text-indigo-deep" },
  listening: { icon: HeadphonesIcon, badge: "bg-sky", text: "text-sky-deep" },
  reading: { icon: LibraryIcon, badge: "bg-teal", text: "text-teal-deep" },
  writing: { icon: PencilIcon, badge: "bg-clay", text: "text-clay-deep" },
  speaking: { icon: MicIcon, badge: "bg-coral", text: "text-coral-deep" },
  pronunciation: { icon: PodcastMicIcon, badge: "bg-blush", text: "text-blush" },
  practice: { icon: TargetIcon, badge: "bg-yellow-deep", text: "text-yellow-deep" },
  quiz: { icon: CheckCircleIcon, badge: "bg-ink", text: "text-ink" },
  review: { icon: ReviewIcon, badge: "bg-gold-deep", text: "text-gold-deep" },
};

export function isLessonKind(value: unknown): value is LessonKind {
  return typeof value === "string" && (LESSON_KINDS as string[]).includes(value);
}
