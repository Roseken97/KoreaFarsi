/** Free talk has no fixed topic; the model follows the learner (see talkPrompt). */
export const FREE_TOPIC = "Free conversation";

/** Real-life situations for situational conversation (Conversation hub → suggested topics). The English name is what the model receives. */
export const TALK_TOPICS: { en: string; fa: string; emoji: string }[] = [
  { en: "Travel and sightseeing", fa: "سفر و گردش", emoji: "✈️" },
  { en: "Shopping", fa: "خرید و فروش", emoji: "🛍️" },
  { en: "Café and restaurant", fa: "کافه و رستوران", emoji: "☕" },
  { en: "Work and job interview", fa: "کار و مصاحبه", emoji: "💼" },
  { en: "University and study", fa: "دانشگاه و تحصیل", emoji: "🎓" },
  { en: "At the hospital", fa: "بیمارستان", emoji: "🏥" },
  { en: "Introducing myself", fa: "معرفی خود", emoji: "👋" },
  { en: "Taxi and subway", fa: "تاکسی و مترو", emoji: "🚇" },
];
