"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/lib/i18n/actions";
import { useI18n } from "@/lib/i18n/client";
import { LOCALES, type Locale } from "@/lib/i18n/config";

/**
 * Segmented EN | فارسی control. Full language settings live in Account (Milestone 2).
 * `glass`: frosted white pill for placing over a photo or film.
 */
export function LanguageSwitch({ className = "", glass = false }: { className?: string; glass?: boolean }) {
  const router = useRouter();
  const { locale, m } = useI18n();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  return (
    <div
      role="radiogroup"
      aria-label={m.language.label}
      className={`inline-flex rounded-full p-1 text-xs font-medium ${
        glass
          ? "border border-white/50 bg-white/20 text-white shadow-[0_10px_30px_-12px_rgb(20_14_38/0.6)] backdrop-blur-xl"
          : "border border-line bg-surface"
      } ${pending ? "opacity-60" : ""} ${className}`}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={l === locale}
          onClick={() => choose(l)}
          lang={l}
          className={`rounded-full px-3 py-1.5 transition ${
            l === locale
              ? "bg-violet text-white"
              : glass
                ? "text-white/85 hover:text-white"
                : "text-ink-soft hover:text-ink"
          }`}
        >
          {m.language[l]}
        </button>
      ))}
    </div>
  );
}
