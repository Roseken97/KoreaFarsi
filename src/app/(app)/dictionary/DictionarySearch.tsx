"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApprovedArt } from "@/components/approved-dlgn/art";
import { useI18n } from "@/lib/i18n/client";

const RECENT_KEY = "kf_dictionary_recent";
const MAX_RECENT = 8;

function naverUrl(query: string) {
  return `https://en.dict.naver.com/#/search?query=${encodeURIComponent(query)}`;
}

function loadRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function DictionarySearch() {
  const { m, locale } = useI18n();
  const tr = (fa: string, en: string) => locale === "fa" ? fa : en;
  const t = m.dictionaryPage;
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    // Hydrate after mount (localStorage is browser-only); keeps SSR markup stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecent(loadRecent());
  }, []);

  function search(word: string) {
    const trimmed = word.trim();
    if (!trimmed) return;
    window.open(naverUrl(trimmed), "_blank", "noopener,noreferrer");
    const next = [trimmed, ...recent.filter((r) => r !== trimmed)].slice(0, MAX_RECENT);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // best-effort only (e.g. private browsing)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    search(query);
  }

  function clearRecent() {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // best-effort only
    }
  }

  return (
    <div className="dict-page dict-useful">
      <section className="dict-intro">
        <div className="dict-new-illustration dict-soft-illustration" aria-hidden="true"><div className="dict-intro-glow"/><ApprovedArt name="dictionary0"/></div>
        <div className="dict-intro-text"><small lang="ko" dir="ltr">한국어 사전</small><h1>{tr("واژهٔ موردنظرت رو جستجو کن","Search for your word")}</h1><p>{tr("دیکشنری کره‌ای و انگلیسی، فقط با یک جستجو.","Korean–English dictionary, one search away.")}</p></div>
      </section>
      <section className="dict-useful-search">
        <form className="dict-search-form" onSubmit={onSubmit}>
          <label className="dict-search-input"><ApprovedArt name="dictionary1"/><input type="search" dir="auto" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("کلمه رو بنویس…","Type a word…")} aria-label={t.placeholder} autoComplete="off"/></label>
          <button type="submit" className="dict-button"><span>{t.search}</span><ApprovedArt name="dictionary2"/></button>
        </form>
        <p className="dict-short-guide">{tr("واژهٔ کره‌ای یا انگلیسی رو بنویس و روی جستجو بزن. نتیجه در Naver باز می‌شه.","Enter a Korean or English word and tap Search. The result opens on Naver.")}</p>
      </section>
      <section className="dict-examples"><div className="dict-section-title"><h2>{tr("با این واژه‌ها امتحان کن","Try these words")}</h2><span className="dict-preview-label" dir="ltr">한국어 · English</span></div>
        <div className="dict-quick-grid">{["학교", "먹다", "school", "friend"].map((word,i)=><button key={word} className="dict-quick-chip" type="button" dir="ltr" onClick={()=>search(word)}><span lang={i<2?"ko":"en"}>{word}</span><ApprovedArt name="dictionary3"/></button>)}</div>
      </section>
      {recent.length > 0 && <section className="dict-recent dict-useful-recent"><div className="dict-section-title"><h2>{t.recent}</h2><button className="dict-clear" onClick={clearRecent} type="button"><ApprovedArt name="dictionary7"/><span>{t.clear}</span></button></div><div className="dict-recent-list">{recent.map(word=><button key={word} className="dict-recent-chip" type="button" dir="auto" onClick={()=>search(word)}><span>{word}</span><ApprovedArt name="dictionary3"/></button>)}</div></section>}
      <section className="dict-tip-card"><span className="dict-tip-icon" aria-hidden="true"><ApprovedArt name="dictionary8"/></span><div className="dict-tip-copy"><h2>{tr("یه نکته برای جستجوی بهتر","A tip for better searches")}</h2><p>{tr("برای جستجوی فعل، بهتره شکل پایه‌اش رو بنویسی.","For verbs, try searching the dictionary form.")}</p><div className="dict-verb-example" dir="ltr"><span lang="ko">먹었어요</span><span aria-hidden="true">→</span><button type="button" onClick={()=>search("먹다")} lang="ko">먹다</button></div></div></section>
    </div>
  );
}
