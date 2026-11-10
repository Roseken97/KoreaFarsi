import type { GrammarData, ListenData, SpeakData } from "./types";
import type { ShadowData } from "@/lib/shadowing/types";

/* Built-in sample content shown while nothing is published yet, so every AI Hub mode has a complete UI.
   Never saved anywhere: ids start with "demo-" and the views skip progress writes when `demo` is set. */

const S = (signedIn: boolean) => signedIn;

export const demoShadow = (signedIn: boolean): ShadowData => ({
  ready: true,
  demo: true,
  signedIn: S(signedIn),
  lessons: [{ id: "demo-lesson", lesson_no: 1, title: "Greetings", title_fa: "سلام و احوال‌پرسی" }],
  progress: {},
  lesson: {
    id: "demo-lesson",
    lesson_no: 1,
    title: "Greetings",
    title_fa: "سلام و احوال‌پرسی",
    subtitle_fa: null,
    poster_url: null,
    banner_url: null,
    duration_seconds: 30,
    sentences: [
      { id: "demo-s1", position: 1, ko: "안녕하세요?", romanization: "annyeonghaseyo?", fa: "سلام!", start: 0, end: 3 },
      { id: "demo-s2", position: 2, ko: "만나서 반갑습니다.", romanization: "mannaseo bangapseumnida", fa: "از دیدنتان خوشحالم.", start: 3, end: 7 },
      { id: "demo-s3", position: 3, ko: "저는 이름이 로즈예요.", romanization: "jeoneun ireumi rojeuyeyo", fa: "اسم من رز است.", start: 7, end: 12 },
    ],
  },
});

export const demoListen = (signedIn: boolean): ListenData => ({
  ready: true,
  demo: true,
  signedIn: S(signedIn),
  done: {},
  lessons: [{ id: "demo-lesson", lesson_no: 1, title: "At the café", title_fa: "در کافه" }],
  lesson: {
    id: "demo-lesson",
    lesson_no: 1,
    title: "At the café",
    title_fa: "در کافه",
    subtitle_fa: null,
    poster_url: null,
    banner_url: null,
    duration_seconds: 30,
    questions: [
      { id: "demo-q1", position: 1, question_fa: "مشتری چه نوشیدنی سفارش داد؟", question_ko: "손님은 무엇을 주문했어요?", options: ["قهوه", "چای", "آب‌پرتقال", "شیر"], answer: 0, explanation_fa: "این یک نمونه است؛ توضیح پاسخ اینجا نمایش داده می‌شود.", start: 0, end: 10 },
      { id: "demo-q2", position: 2, question_fa: "سفارش چند تا بود؟", question_ko: "몇 잔을 주문했어요?", options: ["یکی", "دو تا", "سه تا"], answer: 1, explanation_fa: null, start: 10, end: 20 },
    ],
  },
});

export const demoSpeak = (signedIn: boolean): SpeakData => ({
  ready: true,
  demo: true,
  signedIn: S(signedIn),
  done: {},
  topics: [{ id: "demo-topic", topic_no: 1, title: "Introducing myself", title_fa: "معرفی خود" }],
  topic: {
    id: "demo-topic",
    topic_no: 1,
    title: "Introducing myself",
    title_fa: "معرفی خود",
    subtitle_fa: null,
    banner_url: null,
    prompts: [
      { id: "demo-p1", position: 1, prompt_fa: "خودت را معرفی کن: اسم و ملیتت را بگو.", prompt_ko: "자기소개를 해 보세요.", sample_ko: "안녕하세요. 저는 로즈예요. 이란 사람이에요.", romanization: "annyeonghaseyo. jeoneun rojeuyeyo. iran saramieyo", sample_fa: "سلام. من رز هستم. ایرانی‌ام." },
      { id: "demo-p2", position: 2, prompt_fa: "بگو چه کاری می‌کنی.", prompt_ko: "무슨 일을 해요?", sample_ko: "저는 한국어 선생님이에요.", romanization: "jeoneun hangugeo seonsaengnimieyo", sample_fa: "من معلم کره‌ای هستم." },
    ],
  },
});

export const demoGrammar = (signedIn: boolean): GrammarData => ({
  ready: true,
  demo: true,
  signedIn: S(signedIn),
  done: {},
  points: [
    {
      id: "demo-g1",
      level: "beginner",
      pattern: "은/는",
      title_fa: "نشانه‌ی موضوع جمله",
      summary_fa: "بعد از اسم می‌آید و موضوع جمله را نشان می‌دهد.",
      body_fa: "اگر اسم به حرف صدادار ختم شود «는» و اگر به حرف بی‌صدا ختم شود «은» می‌آید.",
      banner_url: null,
      examples: [
        { ko: "저는 학생이에요.", romanization: "jeoneun haksaengieyo", fa: "من دانشجو هستم." },
        { ko: "책은 비싸요.", romanization: "chaegeun bissayo", fa: "کتاب گران است." },
      ],
      quiz: [{ question: "저___ 학생이에요.", options: ["은", "는", "이"], answer: 1 }],
    },
  ],
});
