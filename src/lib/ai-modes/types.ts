export type Done = Record<string, { done: boolean; score: number | null }>;

export type ListenQuestion = { id: string; position: number; question_fa: string; question_ko: string | null; options: string[]; answer: number; explanation_fa: string | null; start: number; end: number };
export type ListenLesson = { id: string; lesson_no: number; title: string; title_fa: string | null; subtitle_fa: string | null; poster_url: string | null; banner_url: string | null; duration_seconds: number | null; questions: ListenQuestion[] };
export type ListenData = { demo?: boolean; ready: boolean; lesson: ListenLesson | null; lessons: { id: string; lesson_no: number; title: string; title_fa: string | null }[]; done: Done; signedIn: boolean };

export type SpeakPrompt = { id: string; position: number; prompt_fa: string; prompt_ko: string | null; sample_ko: string; romanization: string | null; sample_fa: string | null };
export type DialogueLine = { who: 0 | 1; ko: string; fa: string | null };
export type KoFa = { ko: string; fa: string | null };
export type Speaker = { name: string; image_url: string | null };
export type SpeakTopic = {
  id: string;
  topic_no: number;
  title: string;
  title_fa: string | null;
  subtitle_fa: string | null;
  banner_url: string | null;
  prompts: SpeakPrompt[];
  /** The lesson conversation (Conversation → lesson practice); all optional. */
  video_url?: string | null;
  poster_url?: string | null;
  speakers?: Speaker[];
  dialogue?: DialogueLine[];
  keywords?: KoFa[];
  phrases?: KoFa[];
};
/** The Conversation hub: lesson conversations and how far the learner is. */
export type ConversationHub = { demo?: boolean; topics: { id: string; topic_no: number; title: string; title_fa: string | null }[]; total: number; completed: number; signedIn: boolean };
export type SpeakData = { demo?: boolean; ready: boolean; topic: SpeakTopic | null; topics: { id: string; topic_no: number; title: string; title_fa: string | null }[]; done: Done; signedIn: boolean };

export const GRAMMAR_LEVELS = ["beginner", "elementary", "intermediate", "advanced"] as const;
export type GrammarLevel = (typeof GRAMMAR_LEVELS)[number];
export type GrammarExample = { ko: string; romanization: string | null; fa: string | null };
export type GrammarQuiz = { question: string; options: string[]; answer: number };
export type GrammarPoint = { id: string; level: GrammarLevel; pattern: string; title_fa: string | null; summary_fa: string | null; body_fa: string | null; examples: GrammarExample[]; quiz: GrammarQuiz[]; banner_url: string | null };
export type GrammarData = { demo?: boolean; ready: boolean; points: GrammarPoint[]; done: Done; signedIn: boolean };

/** Admin rows. */
export type ListenLessonRow = Omit<ListenLesson, "questions"> & { video_path: string | null; is_available: boolean; is_preview?: boolean; sort_order: number };
export type SpeakTopicRow = Omit<SpeakTopic, "prompts"> & { video_path: string | null; is_available: boolean; sort_order: number };
export type GrammarPointRow = GrammarPoint & { is_available: boolean; sort_order: number };
