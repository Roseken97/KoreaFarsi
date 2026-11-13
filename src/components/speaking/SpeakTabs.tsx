import Link from "next/link";

/** Speaking has two ways to practise: the guided sentence prompts and a free conversation with the AI. */
export function SpeakTabs({ active, fa = true }: { active: "prompts" | "talk"; fa?: boolean }) {
  const tabs = [
    { id: "prompts", href: "/ai-hub/speak", label: fa ? "تمرین جمله‌ها" : "Sentence practice" },
    { id: "talk", href: "/ai-hub/speak?tab=talk", label: fa ? "مکالمه‌ی آزاد" : "Free conversation" },
  ] as const;
  return (
    <nav className="flex rounded-full bg-white p-1 shadow-[0_8px_20px_-12px_rgba(60,30,120,0.35)] ring-1 ring-[#ece9f6]" aria-label={fa ? "نوع تمرین" : "Practice type"}>
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          aria-current={active === t.id ? "page" : undefined}
          className={`flex-1 rounded-full px-3 py-2 text-center text-[14px] font-bold transition ${active === t.id ? "bg-[linear-gradient(135deg,#9b6bff,#6a35e0)] text-white" : "text-[#6b6a80]"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
