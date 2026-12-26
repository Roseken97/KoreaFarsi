"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { ApprovedArrow, ApprovedAuthFrame, ApprovedField } from "@/components/auth/ApprovedAuth";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { StatusScreen } from "@/components/auth/StatusScreen";
import { MailIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { BirthDateField } from "@/components/profile/BirthDateField";
import { normalizePhone, validBirthDate } from "@/lib/profile/contact";
import { authErrorMessage } from "@/lib/auth/errors";
import { validateEmail, validatePassword } from "@/lib/auth/validation";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/config";
import { createClient, setRememberMe } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Turnstile, hasTurnstile } from "@/components/auth/Turnstile";

type Errors = { name?: string; email?: string; password?: string; phone?: string; birth?: string };

// Sketch 03 step 2: Full Name / Email / Password (no confirm field; the eye toggle covers typos).
export function SignupForm({ next, image }: { next: string; image?: string }) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const t = m.auth.signup;
  const fa = locale !== "en";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [birth, setBirth] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [resentNotice, setResentNotice] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const resetCaptcha = useCallback(() => setCaptchaToken(""), []);

  // After signup the user lands on the "You're In!" screen, which then continues to `next`.
  const successPath = `/auth/success${next !== "/home" ? `?next=${encodeURIComponent(next)}` : ""}`;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errors: Errors = {
      name: name.trim() ? undefined : m.errors.validation.nameRequired,
      email: validateEmail(m, email) || undefined,
      password: validatePassword(m, locale, password) || undefined,
      phone: phone.trim() && !normalizePhone(phone) ? (fa ? "شماره تماس معتبر نیست؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹" : "Enter a valid phone number, e.g. +44 7700 900123") : undefined,
      birth: birth && !validBirthDate(birth) ? (fa ? "تاریخ تولد معتبر نیست." : "Enter a valid birth date.") : undefined,
    };
    setFieldErrors(errors);
    setFormError("");
    if (Object.values(errors).some(Boolean)) return;
    if (!isSupabaseConfigured) return setFormError(m.errors.notConfigured);
    if (hasTurnstile && !captchaToken) return setFormError("لطفاً کپچا را تکمیل کن.");

    setLoading(true);
    setRememberMe(true);
    const { data, error } = await createClient().auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { name: name.trim(), ...(normalizePhone(phone) ? { phone: normalizePhone(phone) } : {}), ...(birth ? { birth_date: birth } : {}) },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(successPath)}`,
        captchaToken,
      },
    });
    setLoading(false);
    if (error) return setFormError(authErrorMessage(m, error));

    // Email confirmation ON → no session yet; OFF → signed in immediately.
    if (data.session) {
      router.replace(successPath);
      router.refresh();
    } else {
      setSentTo(email.trim());
    }
  }

  async function onVerify(e: FormEvent) {
    e.preventDefault();
    if (!sentTo) return;
    setCodeError("");
    setVerifying(true);
    const { data, error } = await createClient().auth.verifyOtp({
      email: sentTo,
      token: code.trim(),
      type: "signup",
    });
    setVerifying(false);
    if (error || !data.session) return setCodeError(t.invalidCode);
    router.replace(successPath);
    router.refresh();
  }

  async function onResend() {
    if (!sentTo) return;
    setResending(true);
    setCodeError("");
    setResentNotice(false);
    const { error } = await createClient().auth.resend({ type: "signup", email: sentTo });
    setResending(false);
    if (error) return setCodeError(authErrorMessage(m, error));
    setResentNotice(true);
  }

  if (sentTo) {
    return (
      <StatusScreen icon={<MailIcon width={30} height={30} />} title={t.checkEmailTitle}>
        <p>{fmt(t.checkEmailBody, { email: `⁦${sentTo}⁩` })}</p>
        <p className="mt-2 text-sm text-ink-faint">{t.checkEmailSpam}</p>
        <form onSubmit={onVerify} noValidate className="mt-6 flex flex-col gap-4 text-start">
          {resentNotice && <Notice tone="success">{t.resent}</Notice>}
          <Field
            label={t.codeLabel}
            ltr
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={t.codePlaceholder}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            error={codeError}
          />
          <Button type="submit" variant="navy" loading={verifying}>
            {t.verify}
          </Button>
          <button
            type="button"
            onClick={onResend}
            disabled={resending}
            className="text-sm font-semibold text-violet-deep hover:underline disabled:opacity-55"
          >
            {t.resend}
          </button>
        </form>
        <Link href="/auth/login" className="mt-8 block font-semibold text-violet-deep hover:underline">
          {t.backToLogin}
        </Link>
      </StatusScreen>
    );
  }

  return (
    <ApprovedAuthFrame signup image={image}>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && <p className="kf-auth-error" role="alert">{formError}</p>}
        <ApprovedField kind="name" name="name" label={fa ? "نام و نام خانوادگی" : "Full name"} placeholder={fa ? "نام و نام خانوادگی" : "Full name"} autoComplete="name" type="text" value={name} onChange={(e) => setName(e.target.value)} error={fieldErrors.name}/>
        <ApprovedField kind="email" type="email" label={fa ? "آدرس ایمیل" : "Email address"} placeholder="name@example.com" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldErrors.email}/>
        <ApprovedField kind="phone" type="tel" label={fa ? "شماره تماس" : "Phone number"} optionalLabel={fa ? "اختیاری" : "optional"} placeholder={fa ? "09xxxxxxxxx" : "+44 7700 900123"} autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={fieldErrors.phone}/>
        <BirthDateField tone="approved" fa={fa} label={fa ? "تاریخ تولد" : "Birth date"} optionalLabel={fa ? "اختیاری" : "optional"} value={birth} onChange={setBirth} error={fieldErrors.birth}/>
        <ApprovedField kind="password" label={m.auth.fields.password} placeholder="••••••••" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={fieldErrors.password}/>
        <p className="hint">{fa ? "حداقل ۸ کاراکتر، شامل حروف انگلیسی و عدد" : "At least 8 characters, including English letters and a number"}</p>
        {hasTurnstile && <div className="captcha-row"><Turnstile responsive onToken={setCaptchaToken} onError={resetCaptcha}/></div>}
        <button className="primary" type="submit" disabled={loading} aria-busy={loading || undefined}>{loading ? <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label={fa ? "در حال انجام" : "Loading"}/> : <>{t.submit} <ApprovedArrow/></>}</button>
        <div className="divider">{fa ? "یا" : "or"}</div>
        <GoogleButton next={next} onError={setFormError} approved="signup"/>
      </form>
      <p className="signup">{fa ? "قبلاً حساب کاربری ساختی؟" : t.haveAccount}{" "}<Link href="/auth/login">{fa ? "وارد شو" : t.loginLink}</Link></p>
    </ApprovedAuthFrame>
  );
}
