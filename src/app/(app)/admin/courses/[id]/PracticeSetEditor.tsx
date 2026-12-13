"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Notice } from "@/components/ui/Notice";
import { saveLessonPracticeSet } from "@/lib/courses/admin-actions";
import { draftLetterExtras } from "@/lib/practice/ai-admin";
import { LETTERS } from "@/lib/practice/hangul";
import { DEFAULT_SET, STAGES, buildStage, itemsOf, sanitizeSet, syllablesOf, type PracticeSet } from "@/lib/practice/staged";

const GROUPS: { label: string; fa: string; chars: string[] }[] = [
  { label: "Simple vowels", fa: "مصوت‌های ساده", chars: ["ㅏ", "ㅑ", "ㅓ", "ㅕ", "ㅗ", "ㅛ", "ㅜ", "ㅠ", "ㅡ", "ㅣ"] },
  { label: "Combined vowels", fa: "مصوت‌های ترکیبی", chars: ["ㅐ", "ㅒ", "ㅔ", "ㅖ", "ㅘ", "ㅙ", "ㅚ", "ㅝ", "ㅞ", "ㅟ", "ㅢ"] },
  { label: "Consonants", fa: "صامت‌ها", chars: ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"] },
  { label: "Double consonants", fa: "صامت‌های مشدد", chars: ["ㄲ", "ㄸ", "ㅃ", "ㅆ", "ㅉ"] },
];
const TYPE_FA: Record<string, string> = { listen: "شنیداری", similar: "حروف مشابه", speak: "گفتاری", write: "نوشتن", combine: "ساخت هجا", match: "اتصال صدا", speed: "سرعت" };
const STAGE_FA = ["مرحله ۱ · آماده‌سازی (همه‌ی حروف، یکی‌یکی)", "مرحله ۲ · ترکیبی", "مرحله ۳ · چالش و ارزیابی"];

/**
 * Smart (generated) practice for a practice card: tap the letters this lesson teaches and the earlier ones to mix
 * in; the app builds a fresh random run of three stages from them every time. "Preview" shows a sample run.
 */
export function PracticeSetEditor({ lessonId, courseId, initial }: { lessonId: string; courseId: string; initial: unknown }) {
  const router = useRouter();
  const start = sanitizeSet(initial);
  const [set, setSet] = useState<PracticeSet>(start ?? DEFAULT_SET);
  const [seed, setSeed] = useState("admin-preview");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [drafting, setDrafting] = useState(false);

  async function draft() {
    setDrafting(true);
    setStatus(null);
