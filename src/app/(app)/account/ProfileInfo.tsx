"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, MailIcon, PencilIcon, UserIcon } from "@/components/icons";

const faNum = (v: string | number) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

/**
 * Account → "Account details": one row per detail — an icon tile and its label at the start, the value at the end
 * in a soft coloured pill. Mirrors itself for Persian (right to left) and English. Email and user ID copy on tap.
 * Missing details link to Edit profile.
 */
export function ProfileInfo({ phone, birthDate, email, userId, fa }: { phone: string | null; birthDate: string | null; email: string; userId: string; fa: boolean }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [today] = useState(() => Date.now());
  const age = birthDate ? Math.floor((today - new Date(`${birthDate}T00:00:00Z`).getTime()) / (365.25 * 24 * 3600 * 1000)) : null;
  const n = (v: string | number) => (fa ? faNum(v) : String(v));

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1400);
    } catch {}
  }

  return (
    <section className="rounded-card bg-surface px-4 pt-4 pb-1.5 shadow-soft">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="font-display text-[17px] font-bold text-violet-deep">{fa ? "اطلاعات حساب" : "Account details"}</h2>
        <Link href="/account/profile" className="flex items-center gap-1.5 text-[14px] font-semibold text-violet-deep">
          <PencilIcon width={17} height={17} />
          {fa ? "ویرایش" : "Edit"}
        </Link>
      </div>
      <ul className="divide-y divide-line/70">
        <Row icon={<UserIcon width={20} height={20} />} label={fa ? "سن" : "Age"}>
          {age !== null ? <span className="text-[17px] font-bold text-ink">{fa ? `${n(age)} سال` : `${age} years`}</span> : <AddLink text={fa ? "افزودن تاریخ تولد" : "Add birthday"} />}
        </Row>
        <Row icon={<PhoneGlyph />} label={fa ? "شماره تماس" : "Phone"}>
          {phone ? (
            <Pill tone="bg-teal-mist">
              <span dir="ltr">{n(phone)}</span>
            </Pill>
          ) : (
            <AddLink text={fa ? "افزودن شماره" : "Add phone"} />
          )}
        </Row>
        {email && (
          <Row icon={<MailIcon width={20} height={20} />} label={fa ? "ایمیل" : "Email"}>
            <Pill tone="bg-indigo-soft" onCopy={() => copy("email", email)} copied={copied === "email"} copyLabel={fa ? "کپی ایمیل" : "Copy email"}>
              <span dir="ltr">{email}</span>
            </Pill>
          </Row>
        )}
        <Row icon={<KeyGlyph />} label={fa ? "شناسه کاربری" : "User ID"}>
          <Pill tone="bg-gold-soft" small onCopy={() => copy("id", userId)} copied={copied === "id"} copyLabel={fa ? "کپی شناسه" : "Copy user ID"}>
            <span dir="ltr">{userId}</span>
          </Pill>
        </Row>
      </ul>
    </section>
  );
}

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-indigo-soft/80 text-violet-deep">{icon}</span>
      <span className="shrink-0 text-[15px] text-ink">{label}</span>
      <span className="flex min-w-0 flex-1 justify-end">{children}</span>
    </li>
  );
}

/** The value in a soft pill; with onCopy the whole pill copies it and shows a copy / done icon. */
function Pill({ children, tone, small = false, onCopy, copied, copyLabel }: { children: ReactNode; tone: string; small?: boolean; onCopy?: () => void; copied?: boolean; copyLabel?: string }) {
  // Values are left-to-right (numbers, email, ID): the cut-off "…" belongs at their end.
  const inner = (
    <>
      <span dir="ltr" className={`min-w-0 truncate font-semibold text-ink ${small ? "text-[11.5px] tracking-tight" : "text-[15.5px]"}`}>{children}</span>
      {onCopy && <span className={`shrink-0 ${copied ? "text-teal-deep" : "text-ink-faint"}`}>{copied ? <CheckIcon width={15} height={15} /> : <CopyIcon width={15} height={15} />}</span>}
    </>
  );
  const cls = `flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-3 py-1 ${tone}`;
  return onCopy ? (
    <button type="button" onClick={onCopy} aria-label={copyLabel} title={copyLabel} className={`${cls} transition active:scale-[0.98]`}>
      {inner}
    </button>
  ) : (
    <span className={cls}>{inner}</span>
  );
}

function AddLink({ text }: { text: string }) {
  return (
    <Link href="/account/profile" className="text-[14px] font-semibold text-violet-deep">
      + {text}
    </Link>
  );
}

const svg = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
function PhoneGlyph() {
  return (
    <svg {...svg}>
      <path d="M5 4.5h3l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5v3a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 6.1 1.5 1.5 0 0 1 5 4.5z" />
    </svg>
  );
}
function KeyGlyph() {
  return (
    <svg {...svg}>
      <circle cx="8" cy="15" r="3.8" />
      <path d="m10.8 12.3 8.2-8.2M16.5 6.6l2.5 2.5M14 9.1l2 2" />
    </svg>
  );
}
