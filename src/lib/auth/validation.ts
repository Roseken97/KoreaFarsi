import { fmt, formatNumber, type Locale, type Messages } from "@/lib/i18n/config";

export const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(m: Messages, email: string) {
  if (!email.trim()) return m.errors.validation.emailRequired;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return m.errors.validation.emailInvalid;
  return "";
}

export function validatePassword(m: Messages, locale: Locale, password: string) {
  if (!password) return m.errors.validation.passwordRequired;
  if (password.length < MIN_PASSWORD_LENGTH)
    return fmt(m.errors.validation.passwordMin, { n: formatNumber(MIN_PASSWORD_LENGTH, locale) });
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return m.errors.validation.passwordComplex;
  return "";
}

/** Only allow same-origin relative paths as post-auth redirect targets. */
export function safeNext(next: string | null | undefined, fallback = "/home") {
  // Only a path on this site. Browsers read "/\\evil.com" (and "/\t/evil.com") like "//evil.com", so backslashes and
  // control characters are refused too, not just a leading "//".
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(next)) return fallback;
  if (next.length > 512) return fallback;
  return next;
}
