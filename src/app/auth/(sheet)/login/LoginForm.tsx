"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthBrand } from "@/components/auth/AuthBrand";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";
import { LockIcon, MailIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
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
  const { m } = useI18n();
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
    <>
      <div className="flex flex-1 flex-col px-1 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <AuthBrand />
        <AuthHeader title={t.title} subtitle={m.auth.login.subtitle} />

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Turnstile onToken={setCaptchaToken} onError={() => setCaptchaToken("")} />
          {formError && <Notice tone="error">{formError}</Notice>}
          <div className="flex flex-col gap-3">
            <Field
              className="auth-approved-field"
              showLabel
              label={m.auth.fields.email}
              icon={<MailIcon width={18} height={18} />}
              iconTint="bg-gold-soft text-gold-deep"
              type="email"
              placeholder="name@example.com"
              ltr
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />
            <Field
              className="auth-approved-field"
              showLabel
              label={m.auth.fields.password}
              icon={<LockIcon width={18} height={18} />}
              iconTint="bg-indigo-soft text-indigo-deep"
              type="password"
              placeholder="••••••••"
              ltr
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 px-1 text-sm text-ink-soft select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-4 rounded accent-ink"
            />
            {t.rememberMe}
          </label>
            <Link
              href="/auth/forgot-password"
              className="text-sm font-medium text-violet hover:underline"
            >
              {t.forgot}
            </Link>
          </div>
            <Button
              type="submit"
              variant="navy"
              loading={loading}
              className="h-12 w-full"
            >
              {t.submit}
            </Button>
        </form>

        <OrDivider label={m.auth.orLoginWith} />
        <div className="flex justify-center">
          <GoogleButton
            next={next}
            remember={remember}
            onError={setFormError}
          />
        </div>

        <p className="pt-6 text-center text-sm text-ink-soft">
          {t.noAccount}{" "}
          <Link
            href={`/auth/signup${next !== "/home" ? `?next=${encodeURIComponent(next)}` : ""}`}
            className="font-semibold text-violet-deep hover:underline"
          >
            {t.signupLink}
          </Link>
        </p>
      </div>
    </>
  );
}
