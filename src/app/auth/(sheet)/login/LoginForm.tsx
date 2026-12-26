"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { ApprovedArrow, ApprovedAuthFrame, ApprovedField } from "@/components/auth/ApprovedAuth";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { authErrorMessage } from "@/lib/auth/errors";
import { validateEmail } from "@/lib/auth/validation";
import { useI18n } from "@/lib/i18n/client";
import { createClient, setRememberMe } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Turnstile, hasTurnstile } from "@/components/auth/Turnstile";

export function LoginForm({
  next,
  callbackFailed,
  otherDevice,
}: {
  next: string;
  callbackFailed: boolean;
  otherDevice?: boolean;
}) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const fa = locale !== "en";
  const t = m.auth.login;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState(
    callbackFailed ? m.errors.callback : otherDevice ? m.errors.otherDevice : "",
  );
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const resetCaptcha = useCallback(() => setCaptchaToken(""), []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errors = {
      email: validateEmail(m, email) || undefined,
      password: password ? undefined : m.errors.validation.passwordRequired,
    };
    setFieldErrors(errors);
    setFormError("");
    if (errors.email || errors.password) return;
    if (!isSupabaseConfigured) return setFormError(m.errors.notConfigured);
    if (hasTurnstile && !captchaToken) return setFormError("لطفاً کپچا را تکمیل کن.");

    setLoading(true);
    setRememberMe(remember);
    const { error } = await createClient().auth.signInWithPassword({
      email: email.trim(),
      password,
      options: { captchaToken },
    });
    if (error) {
      setLoading(false);
      return setFormError(authErrorMessage(m, error));
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <ApprovedAuthFrame>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && <p className="kf-auth-error" role="alert">{formError}</p>}
        <ApprovedField kind="email" label={fa ? "آدرس ایمیل" : "Email address"} type="email" placeholder="name@example.com" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldErrors.email} />
        <ApprovedField kind="password" label={m.auth.fields.password} placeholder="••••••••" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={fieldErrors.password} />
        {hasTurnstile && <div className="captcha-row"><Turnstile responsive onToken={setCaptchaToken} onError={resetCaptcha}/></div>}
        <div className="options">
          <label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}/>{fa ? "مرا به خاطر بسپار" : t.rememberMe}</label>
          <Link href="/auth/forgot-password">{fa ? "فراموشی رمز عبور" : t.forgot}</Link>
        </div>
        <button className="primary" type="submit" disabled={loading} aria-busy={loading || undefined}>
          {loading ? <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label={fa ? "در حال انجام" : "Loading"}/> : <>{fa ? "ورود به حساب" : "Sign in"} <ApprovedArrow/></>}
        </button>
        <div className="divider">{fa ? "یا" : "or"}</div>
        <GoogleButton next={next} remember={remember} onError={setFormError} approved="login"/>
      </form>
      <p className="signup">{fa ? "حساب کاربری نداری؟" : t.noAccount}{" "}<Link href={`/auth/signup${next !== "/home" ? `?next=${encodeURIComponent(next)}` : ""}`}>{fa ? "ثبت‌نام" : t.signupLink}</Link></p>
    </ApprovedAuthFrame>
  );
}
