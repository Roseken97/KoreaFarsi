import { CoverMedia } from "@/components/media/CoverMedia";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";

type Props = {
  title: string;
  koreanLabel: string;
  levelLabel: string | null;
  image?: string | null;
  video?: string | null;
};

/** Use the original full-width course cover whenever actual media exists.
 * Keep the approved illustration/title card for courses with no uploaded media. */
export function CourseIntroHero({ title, koreanLabel, levelLabel, image, video }: Props) {
  if (image || video) {
    return (
      <section className="relative h-56 w-full overflow-hidden rounded-hero shadow-lift max-[370px]:aspect-video max-[370px]:h-auto" aria-label={title}>
        <CoverMedia image={image} video={video} sizes="(min-width: 768px) 42rem, 100vw" priority />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent" aria-hidden="true" />
        <div className="pointer-events-none relative flex h-full flex-col justify-end p-5 max-[370px]:p-3.5">
          <small lang="ko" dir="ltr" className="text-xs font-semibold tracking-wide text-white/85">{koreanLabel}</small>
          <h1 className="mt-1 font-display text-2xl leading-tight font-bold text-white max-[370px]:text-lg" dir="auto">{title}</h1>
          {levelLabel && <p className="mt-1 text-sm font-medium text-white/90">{levelLabel}</p>}
        </div>
      </section>
    );
  }
  return (
    <div className="cl-cover co-detail-hero">
      <div className="co-hero-art"><ApprovedCourseArt name="detailArt" /></div>
      <div className="co-detail-title">
        <small lang="ko" dir="ltr">{koreanLabel}</small>
        <h2 dir="auto">{title}</h2>
        {levelLabel && <span className="co-level">{levelLabel}</span>}
      </div>
    </div>
  );
}
