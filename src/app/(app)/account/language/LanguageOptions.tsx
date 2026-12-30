"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CheckIcon } from "@/components/icons";
import { setLocale } from "@/lib/i18n/actions";
import { useI18n } from "@/lib/i18n/client";
import { LOCALES, type Locale } from "@/lib/i18n/config";

const NATIVE: Record<Locale, { name: string; hint: string; dir: "ltr" | "rtl" }> = {
  en: { name: "한국어 · English", hint: "Left to right", dir: "ltr" },
  fa: { name: "한국어 · فارسی", hint: "راست به چپ", dir: "rtl" },
};

export function LanguageOptions() {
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
    <ul
      role="radiogroup"
      aria-label={m.language.label}
      className="kf-language-options" aria-busy={pending}
    >
      {LOCALES.map((l) => {
        const selected = l === locale;
        return (
          <li key={l}>
            <button
              role="radio"
              aria-checked={selected}
              onClick={() => choose(l)}
              className="kf-language-option" data-selected={selected} disabled={pending}
            >
              <span className="kf-language-mark" aria-hidden="true">{l === "fa" ? "آ" : "Aa"}</span>
              <span className="kf-language-copy">
                <span lang={l} dir={NATIVE[l].dir}>{NATIVE[l].name}</span>
                <small lang={l} dir={NATIVE[l].dir}>{NATIVE[l].hint}</small>
              </span>
              <span className="kf-language-radio" aria-hidden="true">{selected && <CheckIcon width={15} height={15} />}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
