/** Shelves shared by every HaruKorea video section: what is trending now, what is watched most, and the learner's own saves. */
type Rankable = { views: number; likes: number; saves: number; is_new?: boolean; is_featured?: boolean; comments?: number };

/** Trending = editorial picks and new videos first, then the ones people react to (likes, saves, comments), not raw views. */
export function trendingOf<T extends Rankable>(items: T[], n = 10): T[] {
  const score = (v: T) => (v.is_featured ? 1_000_000 : 0) + (v.is_new ? 500_000 : 0) + v.likes + v.saves * 2 + (v.comments ?? 0) * 2;
  return [...items].sort((a, b) => score(b) - score(a) || b.views - a.views).slice(0, n);
}

/** Most viewed = plain view count. */
export function mostViewedOf<T extends { views: number }>(items: T[], n = 10): T[] {
  return [...items].sort((a, b) => b.views - a.views).slice(0, n);
}
