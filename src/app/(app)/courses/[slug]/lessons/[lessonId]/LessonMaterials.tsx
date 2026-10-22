"use client";

import { useState } from "react";
import { LessonCardBody, lessonCardClass, type LessonTone } from "@/components/courses/LessonCard";
import { DictionaryIcon, DownloadIcon, HeadphonesIcon } from "@/components/icons";
import { getLessonMaterialUrl } from "@/lib/courses/actions";
import type { LessonMaterial } from "@/lib/courses/types";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

const AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".aac", ".ogg"];

export function LessonMaterials({ lessonId, materials, locale, tone }: { lessonId: string; materials: LessonMaterial[]; locale: Locale; tone: LessonTone }) {
  return (
    <div className="flex flex-col gap-3">
      {materials.map((mat, i) => (
        <MaterialCard key={i} lessonId={lessonId} material={mat} locale={locale} tone={tone} />
      ))}
    </div>
  );
}

function MaterialCard({ lessonId, material, locale, tone }: { lessonId: string; material: LessonMaterial; locale: Locale; tone: LessonTone }) {
  const { m } = useI18n();
  const t = m.courses.lesson.overview.materials;
  const [loading, setLoading] = useState(false);
  const isAudio = AUDIO_EXTENSIONS.some((ext) => material.file_path.toLowerCase().endsWith(ext));
  const Icon = isAudio ? HeadphonesIcon : DictionaryIcon;
  const title = locale === "en" ? material.title_en || material.title : material.title;

  async function download() {
    setLoading(true);
    const result = await getLessonMaterialUrl(lessonId, material.file_path).catch(() => ({ ok: false as const, error: "generic" as const }));
    setLoading(false);
    if (result.ok) window.open(result.url, "_blank", "noopener,noreferrer");
  }

  return (
    <button onClick={download} disabled={loading} className={`${lessonCardClass} text-start transition hover:bg-cream disabled:opacity-60`}>
      <LessonCardBody
        size="sm"
        tone={tone}
        icon={Icon}
        title={title}
        subtitle={isAudio ? t.listenOffline : t.downloadKeep}
        trailing={<DownloadIcon width={16} height={16} className="shrink-0 text-ink-faint" />}
      />
    </button>
  );
}
