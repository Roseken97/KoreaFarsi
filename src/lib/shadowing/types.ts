export type ShadowSentence = { id: string; position: number; ko: string; romanization: string | null; fa: string | null; start: number; end: number };
export type ShadowLesson = {
  id: string;
  lesson_no: number;
  title: string;
  title_fa: string | null;
  subtitle_fa: string | null;
  poster_url: string | null;
  banner_url: string | null;
  duration_seconds: number | null;
  sentences: ShadowSentence[];
};
export type ShadowStep = { listened: boolean; repeated: boolean; written: boolean };
export type ShadowData = { demo?: boolean; ready: boolean; lesson: ShadowLesson | null; lessons: { id: string; lesson_no: number; title_fa: string | null; title: string }[]; progress: Record<string, ShadowStep>; signedIn: boolean };
