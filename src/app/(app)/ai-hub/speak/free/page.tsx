import type { Metadata } from "next";
import { ChatBox } from "@/components/chat/ChatBox";
import { FREE_TOPIC, TALK_TOPICS } from "@/components/chat/talk-topics";
import { portraitSrc, isPortraitKey } from "@/lib/avatars";
import { getMessages } from "@/lib/i18n/server";
import { getProfile } from "@/lib/profile";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Free talk", robots: NOINDEX };

/**
 * Conversation with the AI in Korean. No parameter: free talk. ?topic=<situation> (from the hub's suggested topics):
 * situational role-play. ?pick=1: the learner picks a situation. ?talk=…: a conversation the vocabulary review set up.
 */
export default async function FreeTalkPage({ searchParams }: PageProps<"/ai-hub/speak/free">) {
  const p = await searchParams;
  const [{ locale }, profile] = await Promise.all([getMessages(), getProfile()]);
  const fa = locale !== "en";

  const situation = typeof p.topic === "string" ? TALK_TOPICS.find((t) => t.en === p.topic) : undefined;
  const linked = typeof p.talk === "string" ? p.talk.slice(0, 300) : null;
  const topic = linked ?? situation?.en ?? (p.pick ? "" : FREE_TOPIC);
  const free = topic === FREE_TOPIC;

  const avatar = profile?.customAvatarUrl || (profile?.avatarKey && isPortraitKey(profile.avatarKey) ? portraitSrc(profile.avatarKey) : null);
  const initial = (profile?.name ?? "").trim().charAt(0).toUpperCase();

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <ChatBox
        key={topic}
        mode="talk"
        topic={topic}
        backHref="/ai-hub/speak"
        title={free ? (fa ? "مکالمه آزاد" : "Free talk") : fa ? "مکالمه موقعیتی" : "Situational talk"}
        subtitle={free ? "Free Talk with AI" : situation ? `${situation.emoji} ${situation.en}` : "Role-play with AI"}
        userAvatar={avatar}
        userInitial={initial}
      />
    </div>
  );
}
