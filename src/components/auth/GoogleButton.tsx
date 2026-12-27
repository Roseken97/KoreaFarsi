"use client";

import { useState } from "react";
import { GoogleIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { authErrorMessage } from "@/lib/auth/errors";
import { useI18n } from "@/lib/i18n/client";
import { createClient, setRememberMe } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { GOOGLE_CLIENT_ID, GoogleIdentityButton } from "./GoogleIdentityButton";

type GoogleButtonProps = {
  next: string;
  remember?: boolean;
  onError: (message: string) => void;
  /** Round white icon button, as in the soft-3D auth reference's social row. */
  round?: boolean;
  /** Frosted glass pill for placing over a photo. */
  glass?: boolean;
  approved?: "login" | "signup";
};

/**
 * Google's in-page button needs every address the site runs on (koreafarsi.ir, www, app.koreafarsi.ir, the vercel.app
 * domain) listed as an "Authorized JavaScript origin" on the Google OAuth client; on an address that isn't, Google
 * shows an error and no sign-in happens. So the default is our own button with the OAuth redirect flow, which only
 * needs Supabase's redirect list. Set NEXT_PUBLIC_GOOGLE_GSI=on once all origins are authorized to use Google's
 * in-page button again (it keeps an installed app in its own window).
 */
const USE_GSI = process.env.NEXT_PUBLIC_GOOGLE_GSI === "on";

export function GoogleButton({ remember = true, round = false, glass = false, approved, ...props }: GoogleButtonProps) {
  const redirect = <GoogleRedirectButton {...props} remember={remember} round={round} glass={glass} approved={approved} />;
  // The glass variant is always the redirect button: Google's in-page button cannot be styled.
  if (glass || !USE_GSI || !GOOGLE_CLIENT_ID || !isSupabaseConfigured) return redirect;
  const gsi = <GoogleIdentityButton {...props} remember={remember} round={round} fallback={redirect} />;
  return approved ? <div className="kf-google-wrapper">{gsi}</div> : gsi;
}

function GoogleRedirectButton({
  next,
  remember = true,
  onError,
  round = false,
  glass = false,
  approved,
}: GoogleButtonProps) {
  const { m, locale } = useI18n();
  const [loading, setLoading] = useState(false);

  async function signIn() {
    if (!isSupabaseConfigured) return onError(m.errors.notConfigured);
    setLoading(true);
    setRememberMe(remember);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    // On success the browser navigates away to Google.
    if (error) {
      setLoading(false);
      onError(authErrorMessage(m, error));
    }
  }

  if (approved) return <button type="button" className="google" disabled={loading} aria-busy={loading || undefined} onClick={signIn}>{loading ? <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" role="status"/> : <GoogleIcon/>}{locale === "en" ? (approved === "signup" ? "Sign up with Google" : "Sign in with Google") : approved === "signup" ? "ثبت‌نام با گوگل" : "ورود با گوگل"}</button>;

  if (round) {
    return (
      <button
        type="button"
        onClick={signIn}
        disabled={loading}
        aria-label={m.auth.google}
        title={m.auth.google}
        className="grid size-12 place-items-center rounded-full border border-line bg-surface transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgb(30_35_64/0.3)] disabled:opacity-55"
      >
        {loading ? (
          <span className="size-5 animate-spin rounded-full border-2 border-ink-faint border-t-transparent" />
        ) : (
          <GoogleIcon width={22} height={22} />
        )}
      </button>
    );
  }

  if (glass) {
    return (
      <button
        type="button"
        onClick={signIn}
        disabled={loading}
        aria-busy={loading || undefined}
        className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full border border-white/45 bg-[#140E26]/35 text-[15px] font-semibold text-white shadow-[0_10px_30px_-12px_rgb(20_14_38/0.6)] backdrop-blur-xl transition hover:bg-[#140E26]/50 active:scale-[0.98] disabled:opacity-55"
      >
        {loading ? <span className="size-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <GoogleIcon width={20} height={20} />}
        {m.auth.google}
      </button>
    );
  }

  return (
    <Button type="button" loading={loading} onClick={signIn} className="h-[47px]! rounded-[15px]! border border-[#e6e4ef]! bg-white! text-[#474660]! shadow-none hover:bg-[#faf9fd]!">
      <GoogleIcon />
      {m.auth.google}
    </Button>
  );
}

export function OrDivider({ label }: { label?: string }) {
  const { m } = useI18n();
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-ink-faint">
      <span className="h-px flex-1 bg-line" />
      {label ?? m.common.or}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
