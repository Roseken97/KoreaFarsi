export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * Set NEXT_PUBLIC_COOKIE_DOMAIN to ".koreafarsi.ir" to share the sign-in between the website and the app host
 * (one login for both). Unset: cookies stay on the host that set them, as before.
 */
export const COOKIE_OPTIONS = process.env.NEXT_PUBLIC_COOKIE_DOMAIN ? { domain: process.env.NEXT_PUBLIC_COOKIE_DOMAIN } : undefined;

/**
 * False until `.env.local` holds real Supabase credentials. The app still
 * renders without them (so the UI can be reviewed), but auth actions show a
 * notice instead of failing silently.
 */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
