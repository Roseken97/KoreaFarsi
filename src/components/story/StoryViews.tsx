"use client";

import { NoticeToast } from "@/components/notifications/NoticeToast";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useMusic } from "@/components/music/MusicProvider";
import { PauseGlyph, PlayGlyph, Skip15Glyph } from "@/components/music/icons";
import { BookmarkI, CcI, ExpandI, HeadphonesI, HeartI, ListI, PencilI, SearchI, TrashI } from "@/components/podcast/icons";
import { BackButton, CARD, CategoryChips, GRAD, PodScreen, RoundButton, SectionTitle } from "@/components/podcast/parts";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { LyricLine } from "@/lib/music/types";
import { formatTime } from "@/lib/music/lyrics";
import { STORY_CATEGORIES, pageAt, type StoryBook, type StoryCategory, type StoryPage } from "@/lib/story/types";
import { ArrowI, ClassicI, FlowerI, GearI, NovelI, OpenBookI, SmileI, WaveI } from "./icons";
import { useStory, type ReadTheme } from "./StoryProvider";

/* ---------- helpers ---------- */

const bookHref = (id: string) => `/korea-life/story/book/${id}`;
const readHref = (id: string) => `/korea-life/story/read/${id}`;
export const episodeHref = (id: string) => `/korea-life/story/episode/${id}`;
/** The Persian (or English) title under the Korean one. */
const subTitle = (b: StoryBook, l: Locale) => (l === "en" ? b.title_en || b.title_fa : b.title_fa || b.title_en);
const CAT_ICON: Record<"all" | StoryCategory, ReactNode> = {
  all: <FlowerI size={24} />,
  novel: <NovelI size={24} />,
  short: <OpenBookI size={24} />,
  classic: <ClassicI size={24} />,
  kids: <SmileI size={24} />,
};

function Row({ children }: { children: ReactNode }) {
  return <div className="pastel-cycle -mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">{children}</div>;
}

function useFlash() {
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };
  const node = toast ? <NoticeToast className="fixed inset-x-0 bottom-44 z-[90] mx-auto">{toast}</NoticeToast> : null;
  return [flash, node] as const;
}

/** Bottom sheet used by the reader (contents, note, settings). */
function Sheet({ open, onClose, title, dark = false, children }: { open: boolean; onClose: () => void; title: string; dark?: boolean; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[95] mx-auto flex max-w-app items-end bg-black/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className={`max-h-[78dvh] w-full overflow-y-auto rounded-t-[30px] px-5 pt-3 pb-10 ${dark ? "bg-[#1d1830] text-white" : "bg-white text-ink"}`}
          >
            <span className={`mx-auto mb-3 block h-1 w-10 rounded-full ${dark ? "bg-white/25" : "bg-line"}`} />
            <h3 className="mb-4 font-display text-[18px] font-bold">{title}</h3>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- cards ---------- */

/** Reference "Featured" card: portrait cover, Korean title, Persian title, chapter count. */
function BookCard({ b, width }: { b: StoryBook; width?: number }) {
  const { m, locale } = useI18n();
  const s = useStory();
  const n = s.chaptersOf(b.id).length;
  return (
    <Link href={bookHref(b.id)} className={`shrink-0 snap-start overflow-hidden ${CARD} ${width ? "" : "w-full"}`} style={width ? { width } : undefined}>
      <span className="relative block aspect-[3/4] bg-[linear-gradient(150deg,var(--mu-c),var(--mu-t))]">
        <CoverMedia image={b.cover_url} video={null} sizes={`${width ?? 180}px`} still />
        {b.is_new && <span className={`absolute start-2 top-2 rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white ${GRAD}`}>NEW</span>}
      </span>
      <span className="block px-2.5 pt-2 pb-2.5 text-center">
        <span lang="ko" className="block truncate text-[15px] font-extrabold">
          {b.title}
        </span>
        {subTitle(b, locale) && (
          <span className="block truncate text-[12px] text-ink-soft" dir="auto">
            {subTitle(b, locale)}
          </span>
        )}
        <span className="mt-1 flex items-center justify-center gap-1 text-[11.5px] text-ink-faint">
          <HeadphonesI size={13} />
          {m.story.chapters.replace("{n}", formatNumber(n, locale))}
        </span>
      </span>
    </Link>
  );
}

/** Animated narration bars (book page, mini bar). */
function Bars({ active, className = "" }: { active: boolean; className?: string }) {
  const h = [0.35, 0.6, 0.9, 0.5, 1, 0.7, 0.4, 0.8, 0.55, 0.3, 0.65, 0.45];
  return (
    <span className={`flex h-6 items-center gap-[3px] ${className}`} aria-hidden>
      {h.map((x, i) => (
        <span key={i} className={`w-[3px] rounded-full bg-current ${active ? "animate-[kf-wave_0.9s_ease-in-out_infinite]" : ""}`} style={{ height: `${x * 100}%`, animationDelay: `${(i % 5) * 0.12}s` }} />
      ))}
    </span>
  );
}

/* ---------- home ---------- */

export function StoryHome({ avatar, announcements }: { name: string | null; avatar: { name: string | null; email: string | null; avatarKey: AvatarKey | null; customAvatarUrl: string | null }; announcements?: ReactNode }) {
  const { m, locale } = useI18n();
  const t = m.story;
  const s = useStory();
  const router = useRouter();
  const [cat, setCat] = useState<"all" | StoryCategory>("all");
  const [query, setQuery] = useState<string | null>(null);
  const books = s.books.filter((b) => cat === "all" || b.category === cat);
  const featured = [...books.filter((b) => b.is_featured), ...books.filter((b) => !b.is_featured)].slice(0, 10);
  const fresh = [...books].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);
  const myBooks = s.favorites.map((id) => s.bookById.get(id)).filter((b): b is StoryBook => !!b);
  const reading = s.progress.map((p) => ({ p, b: s.bookById.get(p.book_id), c: s.chapterById.get(p.chapter_id) })).filter((x) => x.b && x.c).slice(0, 6);
  const hero = s.books.find((b) => b.is_featured) ?? s.books[0];
  const chips = (["all", ...STORY_CATEGORIES] as const).map((k) => ({ key: k, label: t.categories[k], icon: CAT_ICON[k] }));
  const q = (query ?? "").trim().toLowerCase();
  const hits = q ? s.books.filter((b) => [b.title, b.title_fa, b.title_en, b.author, b.author_fa].some((x) => x?.toLowerCase().includes(q))) : null;

  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <span className="rounded-full bg-[linear-gradient(140deg,var(--mu-c),var(--mu-b))] p-[3px]">
          <Avatar name={avatar.name} email={avatar.email} avatarKey={avatar.avatarKey} customAvatarUrl={avatar.customAvatarUrl} size={50} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[20px] font-extrabold">{t.title}</p>
          <p className="truncate text-[13px] text-ink-soft">{t.subtitle}</p>
        </div>
        <RoundButton label={t.search} onClick={() => setQuery((v) => (v === null ? "" : null))} className={query !== null ? "ring-2 ring-(--mu-c)" : ""}>
          <SearchI size={20} />
        </RoundButton>
        <BackButton href="/korea-life" label={t.back} />
      </header>

      {query !== null && (
        <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className="mb-4 h-12 w-full rounded-full bg-white px-5 text-[15px] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
      )}

      {hits ? (
        hits.length ? (
          <div className="pastel-cycle grid grid-cols-2 gap-3">
            {hits.map((b) => (
              <BookCard key={b.id} b={b} />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>
        )
      ) : (
        <>
          <section className="mb-5">
            {announcements ?? (
              <div className="relative h-40 overflow-hidden rounded-[30px] bg-[linear-gradient(140deg,var(--mu-deep),var(--mu-t))] text-white shadow-[0_22px_44px_-22px_color-mix(in_srgb,var(--mu-deep)_90%,transparent)]">
                {hero?.cover_url && (
                  <span className="absolute inset-y-0 end-0 w-[62%]">
                    <CoverMedia image={hero.cover_url} video={null} sizes="260px" priority />
                  </span>
                )}
                <span className="absolute inset-0 bg-[linear-gradient(90deg,var(--mu-deep)_38%,transparent)] rtl:bg-[linear-gradient(270deg,var(--mu-deep)_38%,transparent)]" />
                <span className="absolute inset-y-0 start-0 flex w-[68%] flex-col justify-center gap-2 ps-5">
                  <span className="font-display text-[25px] leading-tight font-extrabold">{t.heroTitle}</span>
                  <span className="text-[12.5px] leading-5 text-white/85">{t.heroBody}</span>
                  {hero && (
                    <button type="button" onClick={() => router.push(bookHref(hero.id))} className="mt-1 flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-ink">
                      <PlayGlyph size={13} />
                      {t.startListening}
                    </button>
                  )}
                </span>
              </div>
            )}
          </section>

          <section className="mb-6">
            <CategoryChips items={chips} active={cat} onChange={(k) => setCat(k as typeof cat)} />
          </section>

          {reading.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<HeadphonesI size={22} />} title={t.continueTitle} />
              <Row>
                {reading.map(({ p, b, c }) => {
                  const frac = c!.duration_seconds ? Math.min(1, p.position / c!.duration_seconds) : 0;
                  return (
                    <Link key={p.book_id} href={readHref(p.chapter_id)} className={`flex w-[250px] shrink-0 snap-start items-center gap-3 p-2 ${CARD}`}>
                      <span className="relative h-[72px] w-[54px] shrink-0 overflow-hidden rounded-[12px] bg-(--mu-c)">
                        <CoverMedia image={b!.cover_url} video={null} sizes="54px" still />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span lang="ko" className="block truncate text-[14.5px] font-extrabold">
                          {b!.title}
                        </span>
                        <span className="block truncate text-[12px] text-ink-soft">{c!.title_fa || t.chapter.replace("{n}", formatNumber(c!.number, locale))}</span>
                        <span className="mt-2 block h-1 overflow-hidden rounded-full bg-(--mu-d)">
                          <span className="block h-full rounded-full bg-(--mu-a)" style={{ width: `${frac * 100}%` }} />
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </Row>
            </section>
          )}

          {featured.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<FlameIcon />} title={t.featured} href="/korea-life/story/library" seeAll={t.seeAll} />
              <Row>
                {featured.map((b) => (
                  <BookCard key={b.id} b={b} width={148} />
                ))}
              </Row>
            </section>
          )}

          {fresh.length > 3 && (
            <section className="mb-7">
              <SectionTitle icon={<NovelI size={22} />} title={t.newBooks} href="/korea-life/story/library" seeAll={t.seeAll} />
              <Row>
                {fresh.map((b) => (
                  <BookCard key={b.id} b={b} width={148} />
                ))}
              </Row>
            </section>
          )}

          <section className="mb-7">
            <SectionTitle icon={<BookmarkI size={22} />} title={m.shelves.myBooks} />
            {myBooks.length > 0 ? (
              <Row>
                {myBooks.map((b) => (
                  <BookCard key={b.id} b={b} width={148} />
                ))}
              </Row>
            ) : (
              <p className="rounded-2xl bg-white/70 px-4 py-3 text-[13px] text-ink-soft">{m.shelves.myEmptyBooks}</p>
            )}
          </section>

          <Link href="/korea-life/story/library" className="relative flex h-[110px] items-center gap-4 overflow-hidden rounded-[26px] bg-[linear-gradient(120deg,#3a2a22,#5a3d2c)] px-5 text-white shadow-[0_18px_36px_-18px_rgba(40,20,10,0.8)]">
            <Shelf books={s.books.slice(0, 6)} mini />
            <span className="relative min-w-0 flex-1">
              <span className="block font-display text-[19px] font-extrabold">{t.library}</span>
              <span className="text-[12.5px] text-white/75">{t.chapters.replace("{n}", formatNumber(s.chapters.length, locale))}</span>
            </span>
            <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white/90 text-ink">
              <ArrowI size={18} className="rtl:-scale-x-100" />
            </span>
          </Link>

          {s.books.length === 0 && <p className={`mt-5 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}
        </>
      )}
    </PodScreen>
  );
}

const FlameIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.5 2.5c.6 3.3-1.5 5.1-3 6.8C8 11 7 12.6 7 15a5 5 0 0 0 10 0c0-2-.8-3.4-1.8-4.6-.2 1.3-.9 2.2-1.9 2.6.7-3.4-.2-7.2-.8-10.5z" />
  </svg>
);

/* ---------- library (reference: books standing on wooden shelves) ---------- */

const SPINES = ["#2f4a5c", "#6b2f35", "#3d5a40", "#7a5a2a", "#2c3352", "#5b3a5e", "#8a6d3b", "#384a3a"];

/** Decorative spines beside the covers so the shelf looks full (stable per row). */
function Spines({ seed, count }: { seed: number; count: number }) {
  return (
    <span className="flex h-full items-end gap-[3px]" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const k = (seed * 7 + i * 3) % SPINES.length;
        return <span key={i} className="block rounded-t-[3px] shadow-[inset_-2px_0_3px_rgba(0,0,0,0.35)]" style={{ width: 9 + ((seed + i) % 3) * 3, height: `${74 + ((seed * 5 + i * 11) % 22)}%`, background: SPINES[k] }} />;
      })}
    </span>
  );
}

function Shelf({ books, mini = false }: { books: StoryBook[]; mini?: boolean }) {
  if (mini)
    return (
      <span className="relative flex h-[66px] items-end gap-1 border-b-4 border-[#2a1b12] pb-0.5" aria-hidden>
        <Spines seed={2} count={3} />
        {books.slice(0, 2).map((b) => (
          <span key={b.id} className="relative h-[60px] w-[44px] overflow-hidden rounded-[4px] shadow-[0_6px_12px_rgba(0,0,0,0.5)]">
            <CoverMedia image={b.cover_url} video={null} sizes="44px" still />
          </span>
        ))}
      </span>
    );
  return null;
}

export function StoryLibrary() {
  const { m, locale } = useI18n();
  const t = m.story;
  const s = useStory();
  const [tab, setTab] = useState<"books" | "reading" | "favorites">("books");
  const [query, setQuery] = useState<string | null>(null);
  const q = (query ?? "").trim().toLowerCase();
  const list = (tab === "books" ? s.books : tab === "favorites" ? s.favorites.map((id) => s.bookById.get(id)) : s.progress.map((p) => s.bookById.get(p.book_id)))
    .filter((b): b is StoryBook => !!b)
    .filter((b) => !q || [b.title, b.title_fa, b.title_en, b.author, b.author_fa].some((x) => x?.toLowerCase().includes(q)));
  const rows: StoryBook[][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2));

  return (
    <div className="-mx-4 -mt-6 min-h-dvh overflow-x-clip bg-[radial-gradient(120%_60%_at_50%_0%,#5b3d2b_0%,#2e1f17_60%,#1c130e_100%)] px-4 pt-5 pb-44 text-white">
      <header className="mb-4 flex items-center gap-3">
        <BackButton href="/korea-life/story" label={t.backToStory} glass />
        <h1 className="min-w-0 flex-1 text-center font-display text-[21px] font-extrabold">{t.library}</h1>
        <button type="button" aria-label={t.search} onClick={() => setQuery((v) => (v === null ? "" : null))} className="grid size-10 place-items-center rounded-full bg-black/25 backdrop-blur-md">
          <SearchI size={19} />
        </button>
      </header>
      {query !== null && <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className="mb-4 h-11 w-full rounded-full bg-white/10 px-5 text-[14.5px] ring-1 ring-white/15 outline-none placeholder:text-white/50" dir="auto" />}
      <div className="mb-5 flex justify-center gap-2">
        {(["books", "reading", "favorites"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`h-10 rounded-full px-4 text-[13px] font-semibold transition ${tab === k ? `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]` : "bg-black/30 text-white/75 ring-1 ring-white/10"}`}>
            {t.libraryTabs[k]}
          </button>
        ))}
      </div>

      {rows.length ? (
        <div className="flex flex-col gap-7">
          {rows.map((row, r) => (
            <div key={r}>
              <div className="flex h-[200px] items-end justify-center gap-2 px-1">
                <Spines seed={r + 1} count={3} />
                {row.map((b) => (
                  <Link key={b.id} href={bookHref(b.id)} className="group relative h-[190px] w-[136px] shrink-0 overflow-hidden rounded-[6px] shadow-[0_14px_24px_-8px_rgba(0,0,0,0.75),inset_0_0_0_1px_rgba(255,255,255,0.08)] transition hover:-translate-y-1">
                    <span className="absolute inset-0 bg-[linear-gradient(150deg,var(--mu-c),var(--mu-t))]" />
                    <CoverMedia image={b.cover_url} video={null} sizes="136px" still />
                    <span className="absolute inset-y-0 start-0 w-2 bg-[linear-gradient(90deg,rgba(0,0,0,0.35),transparent)]" />
                    {!b.cover_url && (
                      <span lang="ko" className="absolute inset-x-2 top-4 text-center font-display text-[17px] font-bold">
                        {b.title}
                      </span>
                    )}
                    {s.favorites.includes(b.id) && (
                      <span className="absolute end-1.5 top-1.5 text-(--mu-b) drop-shadow">
                        <HeartI size={16} filled />
                      </span>
                    )}
                  </Link>
                ))}
                <Spines seed={r + 4} count={row.length === 1 ? 6 : 2} />
              </div>
              {/* the shelf board */}
              <div className="h-3.5 rounded-[3px] bg-[linear-gradient(180deg,#8a5d3e,#5a3b27)] shadow-[0_10px_16px_-4px_rgba(0,0,0,0.7)]" />
              <div className="mt-1.5 flex justify-center gap-6 text-[11.5px] text-white/70">
                {row.map((b) => (
                  <span key={b.id} className="w-[136px] truncate text-center" dir="auto">
                    {subTitle(b, locale) || b.title}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-sm text-white/70">{tab === "reading" ? t.noReading : tab === "favorites" ? t.noFavorites : t.empty}</p>
      )}
    </div>
  );
}

/* ---------- book page (reference: cinematic cover on a desk + "Start the story") ---------- */

export function StoryBookView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.story;
  const s = useStory();
  const router = useRouter();
  const b = s.bookById.get(id);
  if (!b) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;
  const chapters = s.chaptersOf(b.id);
  const prog = s.progressOf(b.id);
  // Chapters with episodes open an episode (like a lesson list); older chapters with one narration open the reader.
  const firstEpisode = chapters.map((c) => s.episodesOf(c.id)[0]).find(Boolean);
  const startHref = prog?.episode_id && s.episodeById.has(prog.episode_id) ? episodeHref(prog.episode_id) : prog?.chapter_id ? readHref(prog.chapter_id) : firstEpisode ? episodeHref(firstEpisode.id) : chapters[0] ? readHref(chapters[0].id) : null;
  const fav = s.favorites.includes(b.id);
  const about = locale === "en" ? b.description_en || b.description : b.description;
  return (
    <div className="-mx-4 -mt-6 min-h-dvh overflow-x-clip bg-[radial-gradient(110%_55%_at_70%_10%,color-mix(in_srgb,var(--mu-t)_55%,#3a2616)_0%,#22170f_55%,#140d09_100%)] px-4 pt-5 pb-44 text-white">
      <header className="flex items-center justify-between">
        <BackButton href="/korea-life/story" label={t.backToStory} glass />
        {s.signedIn && (
          <button type="button" aria-label={t.favorite} aria-pressed={fav} onClick={() => s.toggleFavorite(b.id)} className={`grid size-10 place-items-center rounded-full backdrop-blur-md ${fav ? "bg-white text-(--mu-a)" : "bg-black/25 text-white"}`}>
            <HeartI size={19} filled={fav} />
          </button>
        )}
      </header>

      <div className="mt-4 flex justify-center [perspective:1200px]">
        <motion.div
          initial={{ rotateY: -26, rotateX: 8, y: 12, opacity: 0 }}
          animate={{ rotateY: -14, rotateX: 6, y: 0, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
          className="relative h-[270px] w-[200px] overflow-hidden rounded-[8px] shadow-[24px_30px_50px_-12px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,215,140,0.25)]"
        >
          <span className="absolute inset-0 bg-[linear-gradient(150deg,var(--mu-c),var(--mu-t))]" />
          <CoverMedia image={b.cover_url} video={null} sizes="200px" priority />
          <span className="absolute inset-y-0 start-0 w-3 bg-[linear-gradient(90deg,rgba(0,0,0,0.45),transparent)]" />
          <span className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.18),transparent_40%)]" />
        </motion.div>
      </div>

      <div className="mt-6 text-center">
        <h1 lang="ko" className="font-display text-[28px] font-extrabold">
          {b.title}
        </h1>
        {subTitle(b, locale) && (
          <p className="text-[16px] text-white/80" dir="auto">
            {subTitle(b, locale)}
          </p>
        )}
        <p className="mt-1 text-[12.5px] text-white/60" dir="auto">
          {[b.author_fa || b.author ? t.by.replace("{name}", (locale === "en" ? b.author || b.author_fa : b.author_fa || b.author) ?? "") : null, b.narrator ? t.narrator.replace("{name}", b.narrator) : null].filter(Boolean).join(" · ")}
        </p>
      </div>

      {startHref && (
        <button type="button" onClick={() => router.push(startHref)} className="mx-auto mt-6 flex flex-col items-center gap-2">
          <span className="grid size-16 place-items-center rounded-full bg-white/10 ring-2 ring-white/80 backdrop-blur-md transition active:scale-95">
            <PlayGlyph size={26} className="translate-x-[2px]" />
          </span>
          <span className="text-[16px] font-bold">{prog ? t.resume : t.startStory}</span>
          <Bars active className="text-(--mu-b)" />
        </button>
      )}

      {about && (
        <p className="mt-6 text-[14px] leading-7 text-white/75" dir="auto">
          {about}
        </p>
      )}

      {chapters.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 font-display text-[18px] font-bold">{t.contents}</h2>
          <ul className="pastel-cycle flex flex-col gap-2">
            {chapters.map((c) => {
              const here = prog?.chapter_id === c.id;
              const eps = s.episodesOf(c.id);
              if (eps.length > 0)
                return (
                  <li key={c.id} className="rounded-[20px] bg-white/5 p-3 ring-1 ring-white/10 backdrop-blur-md">
                    <div className="mb-2 flex items-center gap-3 px-1">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-bold tabular-nums">{formatNumber(c.number, locale)}</span>
                      <span className="min-w-0 flex-1">
                        {c.title && <span lang="ko" className="block truncate text-[15px] font-bold">{c.title}</span>}
                        <span className="block truncate text-[12.5px] text-white/65" dir="auto">{c.title_fa || t.chapter.replace("{n}", formatNumber(c.number, locale))}</span>
                      </span>
                      <span className="text-[12px] text-white/55">{locale === "en" ? `${eps.length} episodes` : `${formatNumber(eps.length, locale)} اپیزود`}</span>
                    </div>
                    <ul className="flex flex-col gap-1.5">
                      {eps.map((e) => {
                        const on = prog?.episode_id === e.id;
                        return (
                          <li key={e.id}>
                            <Link href={episodeHref(e.id)} className={`flex items-center gap-3 rounded-[14px] px-3 py-2.5 ${on ? "bg-white/15 ring-1 ring-(--mu-b)" : "bg-white/5"}`}>
                              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-(--mu-a)/80 text-[12px] font-bold tabular-nums">{formatNumber(e.number, locale)}</span>
                              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold" dir="auto">
                                {(locale === "en" ? e.title : e.title_fa || e.title) || (locale === "en" ? `Episode ${e.number}` : `اپیزود ${formatNumber(e.number, locale)}`)}
                              </span>
                              <span className="text-[11.5px] text-white/55">{locale === "en" ? `${e.page_count} pages` : `${formatNumber(e.page_count, locale)} صفحه`}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              return (
                <li key={c.id}>
                  <Link href={readHref(c.id)} className={`flex items-center gap-3 rounded-[18px] p-3 ring-1 backdrop-blur-md ${here ? "bg-white/15 ring-(--mu-b)" : "bg-white/5 ring-white/10"}`}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-bold tabular-nums">{formatNumber(c.number, locale)}</span>
                    <span className="min-w-0 flex-1">
                      {c.title && (
                        <span lang="ko" className="block truncate text-[15px] font-bold">
                          {c.title}
                        </span>
                      )}
                      <span className="block truncate text-[12.5px] text-white/65" dir="auto">
                        {c.title_fa || t.chapter.replace("{n}", formatNumber(c.number, locale))}
                      </span>
                    </span>
                    {c.duration_seconds ? (
                      <span dir="ltr" className="text-[12px] text-white/55 tabular-nums">
                        {formatTime(c.duration_seconds)}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ---------- the reader ---------- */

/**
 * Lines without timestamps (text pasted in before it was timed) are spread evenly over the narration, so the
 * colouring still follows the reading. Timed lines are returned unchanged.
 */
function spreadTimes(lines: LyricLine[], duration: number): LyricLine[] {
  if (!lines.length || lines.some((l) => l.t !== null) || duration <= 0) return lines;
  return lines.map((l, i) => ({ ...l, t: Math.round(((i * duration) / lines.length) * 100) / 100 }));
}

/**
 * A line whose words fill with the palette colours while it is read (karaoke). Only the active line reads the
 * audio clock every frame; read lines are fully coloured and upcoming ones stay plain.
 */
function KaraokeLine({ text, state, start, end, getTime, rtl, className }: { text: string; state: "done" | "active" | "next"; start: number; end: number; getTime: () => number; rtl: boolean; className: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const words = text.split(/(\s+)/);
  const total = Math.max(1, text.replace(/\s+/g, "").length);
  const spans = words.reduce<{ w: string; a: number; b: number; end: number }[]>((out, w) => {
    const before = out.length ? out[out.length - 1].end : 0;
    if (/^\s+$/.test(w) || !w) return [...out, { w, a: -1, b: -1, end: before }];
    return [...out, { w, a: before / total, b: (before + w.length) / total, end: before + w.length }];
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const paint = (p: number) => {
      el.querySelectorAll<HTMLElement>("[data-a]").forEach((s) => {
        const a = Number(s.dataset.a);
        const b = Number(s.dataset.b);
        s.style.setProperty("--w", String(Math.max(0, Math.min(1, (p - a) / Math.max(0.0001, b - a)))));
      });
    };
    if (state !== "active") {
      paint(state === "done" ? 1 : 0);
      return;
    }
    let raf = 0;
    const tick = () => {
      paint(Math.max(0, Math.min(1, (getTime() - start) / Math.max(0.3, end - start))));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [state, start, end, getTime]);

  return (
    <span ref={box} className={className} dir={rtl ? "rtl" : "ltr"}>
      {spans.map((s, i) =>
        s.a < 0 ? (
          s.w
        ) : (
          <span
            key={i}
            data-a={s.a}
            data-b={s.b}
            className="[-webkit-background-clip:text] bg-clip-text text-transparent"
            style={{
              backgroundImage: `linear-gradient(${rtl ? "270deg" : "90deg"}, var(--mu-a) 0%, var(--mu-b) calc(var(--w, 0) * 100%), var(--k-rest) calc(var(--w, 0) * 100%))`,
            }}
          >
            {s.w}
          </span>
        ),
      )}
    </span>
  );
}

/**
 * 16:9 frames that turn like a book page (hinged on the left edge, as Korean books open). Forward: the shown page
 * lifts and turns away over the next one. Back: the previous page turns back in on top.
 */
export function PageFlip({ pages, index, onSwipe, overlay }: { pages: StoryPage[]; index: number; onSwipe: (dir: 1 | -1) => void; overlay?: ReactNode }) {
  const [st, setSt] = useState({ cur: index, prev: null as number | null, forward: true, key: 0 });
  if (st.cur !== index) setSt({ cur: index, prev: st.cur, forward: index > st.cur, key: st.key + 1 });
  const startX = useRef<number | null>(null);
  const img = (i: number | null) => (i === null ? null : (pages[i]?.image ?? null));
  const base = st.prev !== null && !st.forward ? st.prev : st.cur;
  const turning = st.prev === null ? null : st.forward ? st.prev : st.cur;
  // A real leaf: it slows as it rises and drops quickly once past the middle; shadow and sheen follow the motion.
  const TURN = 1.4;
  const ENTER = [0.42, 0, 0.58, 1] as const;

  const face = (i: number | null) => (
    <span className="absolute inset-0 overflow-hidden bg-[linear-gradient(150deg,var(--mu-d),var(--mu-c))]">
      <CoverMedia image={img(i)} video={null} sizes="430px" />
    </span>
  );

  return (
    <div
      className="relative aspect-video touch-pan-y select-none [perspective:1800px]"
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (dx < -40) onSwipe(1);
        else if (dx > 40) onSwipe(-1);
      }}
    >
      <div className="absolute inset-0 overflow-hidden rounded-[18px] shadow-[0_20px_40px_-18px_color-mix(in_srgb,var(--mu-deep)_80%,transparent)]">
        {face(base)}
        {/* the turning page's shadow on the page below */}
        {turning !== null && (
          <motion.span
            key={`sh-${st.key}`}
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(20,10,30,0.55),transparent_70%)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.75, 0] }}
            transition={{ duration: TURN, times: [0, 0.5, 1], ease: "easeInOut" }}
          />
        )}
      </div>
      {turning !== null && (
        <motion.div
          key={st.key}
          className="absolute inset-0 origin-left [transform-style:preserve-3d]"
          // The lift (0° → 90°) takes most of the time so the turn reads clearly; the far half is quick and fades.
          initial={{ rotateY: st.forward ? 0 : -180, opacity: st.forward ? 1 : 0 }}
          animate={
            st.forward
              ? { rotateY: [0, -90, -180], opacity: [1, 1, 0] }
              : { rotateY: [-180, -90, 0], opacity: [0, 1, 1] }
          }
          transition={{ duration: TURN, times: [0, 0.5, 1], ease: [ENTER, ENTER] }}
          onAnimationComplete={() => setSt((s) => (s.key === st.key ? { ...s, prev: null } : s))}
        >
          {/* front: the picture */}
          <span className="absolute inset-0 overflow-hidden rounded-[18px] [backface-visibility:hidden]">
            {face(turning)}
            <motion.span
              className="absolute inset-0 bg-[linear-gradient(270deg,rgba(0,0,0,0.35),rgba(255,255,255,0.12)_40%,transparent)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.1, 0.9, 0.1] }}
              transition={{ duration: TURN, times: [0, 0.5, 1], ease: "easeInOut" }}
            />
          </span>
          {/* back: paper, with the picture showing through faintly */}
          <span className="absolute inset-0 overflow-hidden rounded-[18px] bg-[linear-gradient(90deg,#efe6d4,#faf5ea_40%,#e8dcc4)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="absolute inset-0 -scale-x-100 opacity-[0.12]">
              <CoverMedia image={img(turning)} video={null} sizes="430px" still />
            </span>
          </span>
        </motion.div>
      )}
      {overlay}
    </div>
  );
}

const THEME: Record<ReadTheme, { page: string; panel: string; rest: string; muted: string }> = {
  light: { page: "bg-[radial-gradient(120%_50%_at_50%_0%,var(--mu-e)_0%,#faf7ff_55%,#ffffff_100%)] text-ink", panel: "bg-white ring-1 ring-(--mu-d)", rest: "#a59db5", muted: "text-ink-soft" },
  sepia: { page: "bg-[linear-gradient(180deg,#f3e7cf,#efe2c6)] text-[#43331f]", panel: "bg-[#fbf3e2] ring-1 ring-[#e3d2ae]", rest: "#9c8a6c", muted: "text-[#7a6646]" },
  dark: { page: "bg-[radial-gradient(120%_60%_at_50%_0%,color-mix(in_srgb,var(--mu-deep)_90%,black)_0%,#120e1c_70%)] text-white", panel: "bg-white/[0.06] ring-1 ring-white/10", rest: "#6f6884", muted: "text-white/60" },
};
function Tool({ label, icon, onClick, on = false, theme }: { label: string; icon: ReactNode; onClick: () => void; on?: boolean; theme: { panel: string; muted: string } }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <span className={`grid size-11 place-items-center rounded-full transition active:scale-95 ${on ? "bg-(--mu-a) text-white" : theme.panel}`}>{icon}</span>
      <span className={`max-w-full truncate text-[11px] ${theme.muted}`}>{label}</span>
    </button>
  );
}

const SIZES = [
  { ko: "text-[16px] leading-7", fa: "text-[13px] leading-6" },
  { ko: "text-[19px] leading-8", fa: "text-[14.5px] leading-7" },
  { ko: "text-[23px] leading-9", fa: "text-[16.5px] leading-8" },
];

export function StoryReader({ chapterId }: { chapterId: string }) {
  const { m, locale } = useI18n();
  const t = m.story;
  const s = useStory();
  const music = useMusic();
  const router = useRouter();
  const [flash, toast] = useFlash();
  const [sheet, setSheet] = useState<"toc" | "note" | "settings" | null>(null);
  const [note, setNote] = useState("");
  const [fs, setFs] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const ch = s.chapterById.get(chapterId);
  const book = ch ? s.bookById.get(ch.book_id) : undefined;
  const prog = book ? s.progressOf(book.id) : undefined;
  const [localPos, setLocalPos] = useState(() => (prog?.chapter_id === chapterId ? prog.position : 0));
  const pendingSeek = useRef<number | null>(null);
  const wasLive = useRef(false);
  const live = !!ch && music.current?.id === ch.id;
  const time = live ? music.time : localPos;

  // Seek to the remembered place once the narration has loaded.
  useEffect(() => {
    if (live && music.duration > 0 && pendingSeek.current !== null) {
      music.seek(pendingSeek.current);
      pendingSeek.current = null;
    }
  }, [live, music, music.duration]);

  // When the narration moves on to the next chapter by itself, follow it.
  const curId = music.current?.id ?? null;
  useEffect(() => {
    if (wasLive.current && curId && curId !== chapterId && s.chapterById.get(curId)?.book_id === ch?.book_id) router.replace(readHref(curId));
    wasLive.current = live;
  }, [curId, live, chapterId, ch?.book_id, router, s.chapterById]);

  // Remember the place: every 10 s while playing, and on leaving.
  const getTime = useRef<() => number>(() => 0);
  useEffect(() => {
    getTime.current = () => (live ? (music.getAudio()?.currentTime ?? music.time) : localPos);
  });
  const readTime = useCallback(() => getTime.current(), []);
  useEffect(() => {
    if (!book || !ch || !live) return;
    const save = () => s.saveProgress(book.id, ch.id, getTime.current());
    const id = window.setInterval(() => music.playing && save(), 10000);
    return () => {
      window.clearInterval(id);
      save();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, ch?.id, live, music.playing]);

  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const pages = ch?.pages ?? [];
  const page = pageAt(pages, time);
  const transcript = ch ? spreadTimes(ch.transcript, ch.duration_seconds ?? 0) : [];
  // The whole text scrolls like lyrics; the line being read is highlighted and kept in view.
  const lines = transcript.map((line, i) => ({ line, i }));
  const activeIdx = ch ? transcript.reduce((acc, l, i) => (l.t !== null && l.t <= time + 0.05 ? i : acc), -1) : -1;

  // Keep the line being read in view inside the text panel.
  useEffect(() => {
    const box = panel.current;
    const el = box?.querySelector<HTMLElement>(`[data-line="${activeIdx}"]`);
    if (!box || !el) return;
    box.scrollTo({ top: el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2, behavior: "smooth" });
  }, [activeIdx, page]);

  if (!ch || !book) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;
  const chapters = s.chaptersOf(book.id);
  const theme = THEME[s.settings.theme];
  const size = SIZES[s.settings.size];
  const duration = live && music.duration ? music.duration : (ch.duration_seconds ?? 0);
  const bookmarkHere = s.marks.find((mk) => mk.chapter_id === ch.id && mk.page === page && !mk.note);
  const bookMarks = s.marks.filter((mk) => s.chapterById.get(mk.chapter_id)?.book_id === book.id);

  function start() {
    if (!ch) return;
    pendingSeek.current = localPos > 1 ? localPos : null;
    music.play(ch.id, chapters.map((c) => c.id));
  }
  function goTo(i: number) {
    const p = pages[Math.max(0, Math.min(pages.length - 1, i))];
    if (!p) return;
    if (live) music.seek(p.t + 0.01);
    else setLocalPos(p.t);
  }
  function lineSeek(l: LyricLine) {
    if (l.t === null) return;
    if (live) music.seek(l.t);
    else setLocalPos(l.t);
  }
  async function fullscreen() {
    const el = root.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await el.requestFullscreen();
        await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape").catch(() => {});
      }
    } catch {
      /* not allowed here (e.g. iPhone Safari): keep the normal layout */
    }
  }

  const lineState = (i: number) => (i < activeIdx ? "done" : i === activeIdx && time > 0 ? "active" : "next") as "done" | "active" | "next";
  const lineEnd = (i: number) => {
    const next = transcript.slice(i + 1).find((l) => l.t !== null)?.t;
    return next ?? duration ?? (transcript[i].t ?? 0) + 4;
  };
  const text = (
    <div className="flex flex-col gap-3">
      {lines.length ? (
        lines.map(({ line, i }) => {
          const stt = lineState(i);
          return (
            <button key={i} type="button" data-line={i} onClick={() => lineSeek(line)} className={`rounded-[16px] px-2 py-1.5 text-start transition ${stt === "active" ? "bg-[color-mix(in_srgb,var(--mu-c)_22%,transparent)]" : ""}`}>
              {s.settings.showKo && line.ko && (
                <KaraokeLine text={line.ko} state={stt} start={line.t ?? 0} end={lineEnd(i)} getTime={readTime} rtl={false} className={`block font-bold ${size.ko}`} />
              )}
              {s.settings.showFa && line.fa && (
                <KaraokeLine text={line.fa} state={stt} start={line.t ?? 0} end={lineEnd(i)} getTime={readTime} rtl className={`mt-0.5 block ${size.fa}`} />
              )}
            </button>
          );
        })
      ) : (
        <p className={`py-4 text-center text-sm ${theme.muted}`}>{transcript.length ? t.noText : t.noTranscript}</p>
      )}
    </div>
  );

  const startOverlay = !live && (
    <button type="button" onClick={start} className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-[18px] bg-[linear-gradient(180deg,rgba(0,0,0,0.05),color-mix(in_srgb,var(--mu-deep)_75%,transparent))] text-white">
      <span className="grid size-16 place-items-center rounded-full bg-white/15 ring-2 ring-white backdrop-blur-md">
        <PlayGlyph size={26} className="translate-x-[2px]" />
      </span>
      <span className="text-[15px] font-bold">{localPos > 1 ? t.resume : t.startStory}</span>
      <Bars active className="text-white/90" />
    </button>
  );

  const pageNav = pages.length > 1 && (
    <div dir="ltr" className="mt-3 flex items-center justify-center gap-4">
      <button type="button" aria-label={t.prevPage} onClick={() => goTo(page - 1)} disabled={page === 0} className="grid size-9 place-items-center rounded-full disabled:opacity-30">
        <ArrowI left size={20} />
      </button>
      <span className={`min-w-20 rounded-full px-3 py-1 text-center text-[13px] font-semibold tabular-nums ${theme.panel}`}>{t.pageOf.replace("{n}", String(page + 1)).replace("{total}", String(pages.length))}</span>
      <button type="button" aria-label={t.nextPage} onClick={() => goTo(page + 1)} disabled={page >= pages.length - 1} className="grid size-9 place-items-center rounded-full disabled:opacity-30">
        <ArrowI size={20} />
      </button>
    </div>
  );

  const controls = (
    <div className={`rounded-[24px] p-3 backdrop-blur-xl ${s.settings.theme === "dark" || fs ? "bg-[#1d1830]/90 text-white ring-1 ring-white/10" : "bg-white/92 text-ink shadow-[0_18px_40px_-18px_color-mix(in_srgb,var(--mu-t)_60%,transparent)] ring-1 ring-(--mu-d)"}`}>
      <div dir="ltr" className="flex items-center gap-2 text-[11.5px] tabular-nums">
        <span className="w-10">{formatTime(time)}</span>
        <div className="relative h-1.5 flex-1 rounded-full bg-[color-mix(in_srgb,var(--mu-c)_45%,transparent)]">
          <span className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,var(--mu-b),var(--mu-a))]" style={{ width: `${duration ? Math.min(100, (time / duration) * 100) : 0}%` }} />
          {/* page marks on the timeline */}
          {duration > 0 && pages.slice(1).map((p, i) => <span key={i} className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-current opacity-25" style={{ left: `${(p.t / duration) * 100}%` }} />)}
          <input type="range" min={0} max={duration || 0} step={0.5} value={Math.min(time, duration || 0)} onChange={(e) => (live ? music.seek(Number(e.target.value)) : setLocalPos(Number(e.target.value)))} aria-label="seek" className="absolute inset-0 -my-2 h-5 w-full cursor-pointer opacity-0" />
        </div>
        <span className="w-10 text-end">{formatTime(duration)}</span>
      </div>
      <div dir="ltr" className="mt-2 flex items-center justify-between">
        <button type="button" onClick={() => s.setSettings({ showFa: !s.settings.showFa })} aria-pressed={s.settings.showFa} aria-label="CC" className={`grid size-10 place-items-center rounded-full ${s.settings.showFa ? "text-(--mu-a)" : "opacity-60"}`}>
          <CcI size={21} />
        </button>
        <button type="button" onClick={() => (live ? music.skip(-15) : setLocalPos((p) => Math.max(0, p - 15)))} aria-label="-15s" className="grid size-10 place-items-center rounded-full">
          <Skip15Glyph size={22} />
        </button>
        <button type="button" onClick={() => (live ? music.toggle() : start())} aria-label={live && music.playing ? "pause" : "play"} className="grid size-14 place-items-center rounded-full text-white shadow-[0_12px_26px_-8px_color-mix(in_srgb,var(--mu-a)_75%,transparent)] transition active:scale-95" style={{ background: "linear-gradient(160deg,var(--mu-b),var(--mu-a))" }}>
          {live && music.loading ? <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : live && music.playing ? <PauseGlyph size={22} /> : <PlayGlyph size={22} className="translate-x-[1px]" />}
        </button>
        <button type="button" onClick={() => (live ? music.skip(15) : setLocalPos((p) => p + 15))} aria-label="+15s" className="grid size-10 place-items-center rounded-full">
          <Skip15Glyph size={22} forward />
        </button>
        <button type="button" onClick={music.cycleRate} aria-label={t.speed} className="grid h-10 min-w-10 place-items-center rounded-full px-1 text-[13px] font-bold tabular-nums">
          {music.rate}×
        </button>
      </div>
    </div>
  );


  return (
    <div ref={root} className={fs ? "fixed inset-0 z-[100] flex flex-col bg-black text-white" : `-mx-4 -mt-6 min-h-dvh overflow-x-clip px-4 pt-5 pb-64 ${theme.page}`} style={{ ["--k-rest" as string]: fs ? "#cfc8dc" : theme.rest }}>
      {fs ? (
        <>
          <div className="relative flex flex-1 items-center justify-center p-3">
            <div className="w-full max-w-[min(100%,calc((100dvh-140px)*16/9))]">
              <PageFlip pages={pages} index={page} onSwipe={(d) => goTo(page + d)} overlay={startOverlay} />
            </div>
            {lines.length > 0 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 mx-auto w-fit max-w-[88%] rounded-[18px] bg-black/55 px-5 py-2.5 text-center backdrop-blur-md">
                {lines
                  .filter(({ i }) => i === Math.max(activeIdx, lines[0].i))
                  .map(({ line, i }) => (
                    <div key={i}>
                      {s.settings.showKo && line.ko && <KaraokeLine text={line.ko} state={lineState(i)} start={line.t ?? 0} end={lineEnd(i)} getTime={readTime} rtl={false} className="block text-[20px] leading-8 font-bold" />}
                      {s.settings.showFa && line.fa && <KaraokeLine text={line.fa} state={lineState(i)} start={line.t ?? 0} end={lineEnd(i)} getTime={readTime} rtl className="block text-[15px] leading-7" />}
                    </div>
                  ))}
              </div>
            )}
            <button type="button" onClick={fullscreen} aria-label={t.fullscreen} className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-black/40 backdrop-blur-md">
              <ExpandI size={19} />
            </button>
          </div>
          <div className="px-3 pb-3">{controls}</div>
        </>
      ) : (
        <>
          <header className="mb-4 flex items-center gap-3">
            <BackButton href={bookHref(book.id)} label={t.backToStory} />
            <div className="min-w-0 flex-1 text-center">
              <p lang="ko" className="truncate font-display text-[18px] font-extrabold">
                {book.title}
              </p>
              <p className={`truncate text-[12.5px] ${theme.muted}`} dir="auto">
                {[ch.title, ch.title_fa || t.chapter.replace("{n}", formatNumber(ch.number, locale))].filter(Boolean).join(" · ")}
              </p>
            </div>
            <button type="button" onClick={fullscreen} aria-label={t.fullscreen} className={`grid size-10 place-items-center rounded-full ${theme.panel}`}>
              <ExpandI size={19} />
            </button>
          </header>

          {pages.length ? (
            <PageFlip pages={pages} index={page} onSwipe={(d) => goTo(page + d)} overlay={startOverlay} />
          ) : (
            <div className="relative aspect-video overflow-hidden rounded-[18px] bg-[linear-gradient(150deg,var(--mu-d),var(--mu-c))]">
              <CoverMedia image={book.cover_url} video={null} sizes="430px" />
              {startOverlay}
            </div>
          )}
          {pageNav}

          <div className="pastel-cycle mt-4 flex justify-between gap-1">
            <Tool label={t.contents} icon={<ListI size={20} />} onClick={() => setSheet("toc")} theme={theme} />
            <Tool
              label={t.bookmark}
              icon={<BookmarkI size={19} filled={!!bookmarkHere} />}
              on={!!bookmarkHere}
              theme={theme}
              onClick={async () => {
                if (!s.signedIn) return flash(t.signIn);
                if (bookmarkHere) await s.removeMark(bookmarkHere.id);
                else if (await s.addMark(ch.id, page, null)) flash(t.bookmarked);
              }}
            />
            <Tool label={t.note} icon={<PencilI size={19} />} theme={theme} onClick={() => (s.signedIn ? setSheet("note") : flash(t.signIn))} />
            <Tool label={t.audioOnly} icon={<WaveI size={20} />} theme={theme} onClick={() => (live ? music.openPlayer(true) : start())} />
            <Tool label={t.settings.split(" ")[0]} icon={<GearI size={20} />} theme={theme} onClick={() => setSheet("settings")} />
          </div>

          <div ref={panel} className={`relative mt-4 max-h-[42dvh] overflow-y-auto rounded-[24px] p-3 ${theme.panel}`}>
            {text}
          </div>

          <div className="fixed inset-x-0 bottom-[96px] z-[46] mx-auto w-full max-w-app px-3">{controls}</div>
        </>
      )}

      {/* contents + bookmarks/notes */}
      <Sheet open={sheet === "toc"} onClose={() => setSheet(null)} title={t.contents} dark={s.settings.theme === "dark"}>
        <ul className="pastel-cycle flex flex-col gap-1.5">
          {chapters.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setSheet(null);
                  if (c.id === ch.id) return;
                  if (live) music.play(c.id, chapters.map((x) => x.id));
                  router.replace(readHref(c.id));
                }}
                className={`flex w-full items-center gap-3 rounded-[16px] p-2.5 text-start ${c.id === ch.id ? "bg-(--mu-a) text-white" : "hover:bg-black/5"}`}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-black/10 text-[13px] font-bold">{formatNumber(c.number, locale)}</span>
                <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">
                  {[c.title, c.title_fa].filter(Boolean).join(" · ") || t.chapter.replace("{n}", formatNumber(c.number, locale))}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <h4 className="mt-6 mb-2 font-bold">{t.marks}</h4>
        {bookMarks.length ? (
          <ul className="pastel-cycle flex flex-col gap-2">
            {bookMarks.map((mk) => {
              const mc = s.chapterById.get(mk.chapter_id);
              return (
                <li key={mk.id} className="flex items-start gap-2 rounded-[16px] bg-black/5 p-2.5">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-start"
                    onClick={() => {
                      setSheet(null);
                      if (mk.chapter_id !== ch.id) router.replace(readHref(mk.chapter_id));
                      else goTo(mk.page);
                    }}
                  >
                    <span className="flex items-center gap-1.5 text-[13px] font-bold">
                      {mk.note ? <PencilI size={14} /> : <BookmarkI size={14} filled />}
                      {[mc ? t.chapter.replace("{n}", formatNumber(mc.number, locale)) : null, t.page.replace("{n}", formatNumber(mk.page + 1, locale))].filter(Boolean).join(" · ")}
                    </span>
                    {mk.note && (
                      <span className="mt-1 block text-[13px] leading-6 opacity-80" dir="auto">
                        {mk.note}
                      </span>
                    )}
                  </button>
                  <button type="button" aria-label="delete" onClick={() => s.removeMark(mk.id)} className="grid size-8 place-items-center rounded-full opacity-60 hover:opacity-100">
                    <TrashI size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm opacity-70">{t.noMarks}</p>
        )}
      </Sheet>

      <Sheet open={sheet === "note"} onClose={() => setSheet(null)} title={`${t.note} · ${t.page.replace("{n}", formatNumber(page + 1, locale))}`} dark={s.settings.theme === "dark"}>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={5} maxLength={1000} placeholder={t.notePlaceholder} className="w-full rounded-[18px] bg-black/5 p-4 text-[15px] leading-7 outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
        <button
          type="button"
          disabled={!note.trim()}
          onClick={async () => {
            if (await s.addMark(ch.id, page, note)) {
              setNote("");
              setSheet(null);
              flash(t.noteSaved);
            }
          }}
          className={`mt-3 h-12 w-full rounded-full font-bold text-white ${GRAD} disabled:opacity-50`}
        >
          {t.saveNote}
        </button>
      </Sheet>

      <Sheet open={sheet === "settings"} onClose={() => setSheet(null)} title={t.settings} dark={s.settings.theme === "dark"}>
        <div className="flex flex-col gap-5">
          {[
            { label: t.showKorean, on: s.settings.showKo, set: (v: boolean) => s.setSettings({ showKo: v }) },
            { label: t.showPersian, on: s.settings.showFa, set: (v: boolean) => s.setSettings({ showFa: v }) },
          ].map((x) => (
            <label key={x.label} className="flex items-center justify-between gap-3">
              <span className="font-semibold">{x.label}</span>
              <button type="button" role="switch" aria-checked={x.on} onClick={() => x.set(!x.on)} className={`relative h-7 w-12 rounded-full transition ${x.on ? "bg-(--mu-a)" : "bg-black/15"}`}>
                <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${x.on ? "start-6" : "start-1"}`} />
              </button>
            </label>
          ))}
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold">{t.fontSize}</span>
            <div dir="ltr" className="flex gap-1 rounded-full bg-black/5 p-1">
              {(["A-", "A", "A+"] as const).map((l, i) => (
                <button key={l} type="button" onClick={() => s.setSettings({ size: i as 0 | 1 | 2 })} className={`h-9 min-w-11 rounded-full px-2 text-[14px] font-bold ${s.settings.size === i ? "bg-(--mu-a) text-white" : ""}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="font-semibold">{t.speed}</span>
            <div dir="ltr" className="mt-2 flex gap-2">
              {[0.75, 1, 1.25, 1.5].map((r) => (
                <button key={r} type="button" onClick={() => music.setPlaybackRate(r)} className={`h-9 flex-1 rounded-full text-[13px] font-bold ${music.rate === r ? "bg-(--mu-a) text-white" : "bg-black/5"}`}>
                  {r}x
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="font-semibold">{t.theme}</span>
            <div className="pastel-cycle mt-2 grid grid-cols-3 gap-2">
              {(["light", "sepia", "dark"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => s.setSettings({ theme: k })}
                  className={`flex h-14 flex-col items-center justify-center rounded-[16px] text-[12.5px] font-semibold ring-2 ${k === "light" ? "bg-white text-ink" : k === "sepia" ? "bg-[#f3e7cf] text-[#43331f]" : "bg-[#1d1830] text-white"} ${s.settings.theme === k ? "ring-(--mu-a)" : "ring-transparent"}`}
                >
                  {t.themes[k]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Sheet>

      {toast}
    </div>
  );
}

/* ---------- mini bar (outside the reader) ---------- */

export function StoryMiniBar() {
  const { m } = useI18n();
  const music = useMusic();
  const s = useStory();
  const path = usePathname();
  const router = useRouter();
  const cur = music.current;
  const hidden = !cur || path.startsWith("/korea-life/story/read/");
  const frac = music.duration > 0 ? Math.min(1, music.time / music.duration) : 0;
  const ch = cur ? s.chapterById.get(cur.id) : undefined;
  return (
    <AnimatePresence>
      {!hidden && cur && (
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="fixed inset-x-0 bottom-[100px] z-[45] mx-auto w-full max-w-app px-3">
          <div className="relative flex items-center gap-3 overflow-hidden rounded-[22px] bg-white/92 p-2 pe-3 shadow-[0_14px_34px_-14px_color-mix(in_srgb,var(--mu-a)_55%,transparent)] ring-1 ring-(--mu-d) backdrop-blur-md">
            <button type="button" onClick={() => router.push(readHref(cur.id))} className="flex min-w-0 flex-1 items-center gap-3 text-start" aria-label={m.story.nowPlaying}>
              <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded-[6px] bg-(--mu-c)">
                <CoverMedia image={cur.cover_url} video={null} sizes="36px" still />
              </span>
              <span className="min-w-0">
                <span lang="ko" className="block truncate text-[14px] font-bold">
                  {cur.title}
                </span>
                <span className="block truncate text-[12px] text-ink-soft" dir="auto">
                  {ch?.title_fa || cur.artist}
                </span>
              </span>
            </button>
            <Bars active={music.playing} className="text-(--mu-a)" />
            <button type="button" onClick={music.toggle} aria-label="play" className="grid size-10 shrink-0 place-items-center rounded-full text-white" style={{ background: "linear-gradient(160deg,var(--mu-b),var(--mu-a))" }}>
              {music.playing ? <PauseGlyph size={17} /> : <PlayGlyph size={17} className="translate-x-[1px]" />}
            </button>
            <span className="absolute inset-x-0 bottom-0 h-[3px] bg-(--mu-d)">
              <span className="block h-full bg-(--mu-a)" style={{ width: `${frac * 100}%` }} />
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
