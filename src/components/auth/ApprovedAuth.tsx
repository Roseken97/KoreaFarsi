"use client";
import Image from "next/image";
import Link from "next/link";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";
import "./approved-auth.css";

export function ApprovedArrow({ chevron = false }: { chevron?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={chevron ? 1.8 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={chevron ? "m9 6 6 6-6 6" : "M19 12H5m7 7-7-7 7-7"}/></svg>;
}

export function ApprovedAuthIcon({ kind }: { kind: "email" | "password" | "name" | "phone" | "eye" | "eyeOff" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "email" ? <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></> :
      kind === "password" ? <><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></> :
      kind === "name" ? <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/></> :
      kind === "phone" ? <><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M10 6h4m-3 12h2"/></> :
      <><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>{kind === "eyeOff" && <path d="m3 3 18 18"/>}</>}
  </svg>;
}

export function ApprovedAuthFrame({ signup = false, image, children }: { signup?: boolean; image?: string; children: ReactNode }) {
  const { locale } = useI18n();
  const fa = locale !== "en";
  return <div className={`kf-auth-exact${signup ? " kf-signup-exact" : ""}`} lang={locale} dir={fa ? "rtl" : "ltr"}>
    <div className="glow"/><div className="decor"/><div className="decor2"/>
    <header className="top"><Link className="back" href="/" aria-label={fa ? "بازگشت" : "Back"}><ApprovedArrow/></Link><span>{signup ? (fa ? "ثبت‌نام" : "Sign up") : (fa ? "حساب کاربری" : "Account")}</span></header>
    <section className="brandhero"><span className="brandmark"><Image src={image || "/approved-auth/dd5de5dce7fcf084.png"} width={75} height={75} alt={fa ? "لوگوی کوریافارسی" : "KoreaFarsi logo"} priority unoptimized/></span><b>KoreaFarsi</b><p className="ko" lang="ko" dir="ltr">안녕하세요</p></section>
    <section className="intro"><h1>{fa ? "به کوریافارسی خوش اومدی!" : "Welcome to KoreaFarsi!"}</h1><p>{signup ? (fa ? "حساب کاربری‌ات رو بساز و یادگیری رو شروع کن." : "Create your account and start learning.") : (fa ? "برای ادامهٔ یادگیری وارد حساب کاربری‌ات شو." : "Sign in to your account to continue learning.")}</p></section>
    {children}
  </div>;
}

type ApprovedFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id"> & {
  label: string;
  kind: "email" | "password" | "name" | "phone";
  optionalLabel?: string;
  error?: string;
};
export function ApprovedField({ label, kind, optionalLabel, error, ...props }: ApprovedFieldProps) {
  const id = useId();
  const { m, locale } = useI18n();
  const [revealed, setRevealed] = useState(false);
  return <div className={`field ${kind}`}>
    <label htmlFor={id}>{label}{optionalLabel && <> <span className="optional">({optionalLabel})</span></>}</label>
    <div className="input">
      <span className="symbol" aria-hidden="true"><ApprovedAuthIcon kind={kind}/></span>
      <input {...props} id={id} type={kind === "password" ? (revealed ? "text" : "password") : props.type} dir={kind === "name" ? (locale === "en" ? "ltr" : "rtl") : "ltr"} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? id + "-error" : undefined}/>
      {kind === "password" && <button className="eye" type="button" onClick={() => setRevealed(v => !v)} aria-label={revealed ? m.auth.fields.hidePassword : m.auth.fields.showPassword}><ApprovedAuthIcon kind={revealed ? "eyeOff" : "eye"}/></button>}
    </div>
    {error && <p className="kf-auth-error" id={id + "-error"} role="alert">{error}</p>}
  </div>;
}
