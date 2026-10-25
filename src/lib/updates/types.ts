/** Mirrors public.app_releases (supabase/migrations/0033_app_releases.sql). */
export type AppRelease = {
  id: string;
  version: string;
  title: string;
  title_en: string | null;
  notes: string;
  notes_en: string | null;
  mandatory: boolean;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
};

/** What the app needs to show the update prompt (the newest published release, in one language). */
export type ReleaseNotice = { id: string; version: string; title: string; notes: string; mandatory: boolean; publishedAt: string };

export const RELEASE_COLUMNS = "id, version, title, title_en, notes, notes_en, mandatory, is_published, published_at, created_at";

export function toNotice(r: AppRelease, locale: "fa" | "en"): ReleaseNotice {
  return {
    id: r.id,
    version: r.version,
    title: locale === "en" ? r.title_en || r.title : r.title,
    notes: locale === "en" ? r.notes_en || r.notes : r.notes,
    mandatory: r.mandatory,
    publishedAt: r.published_at ?? r.created_at,
  };
}
