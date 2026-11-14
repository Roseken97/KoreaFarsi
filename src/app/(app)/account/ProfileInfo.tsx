"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, MailIcon, UserIcon } from "@/components/icons";

const faNum = (v: string | number) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

/**
 * Account → details card, per the design: a 2×2 grid split by thin lines — age | phone, email | user ID. Each cell has
 * an icon tile and its label on one line and the value under it. Email and user ID copy on tap. Mirrors per language.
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
    <section className="grid grid-cols-2 overflow-hidden rounded-[28px] bg-surface px-1 shadow-soft [&>*:nth-child(2n)]:border-s [&>*:nth-child(2n)]:border-line/70 [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-line/70">
      <Cell icon={<UserIcon width={19} height={19} />} label={fa ? "سن" : "Age"}>
        {age !== null ? <span className="text-[19px] font-bold">{fa ? `${n(age)} سال` : `${age} years`}</span> : <Add text={fa ? "افزودن" : "Add"} />}
      </Cell>
      <Cell icon={<PhoneGlyph />} label={fa ? "شماره تماس" : "Phone"}>
        {phone ? (
          <span dir="ltr" className="text-[17px] font-bold">
            {n(phone)}
          </span>
        ) : (
          <Add text={fa ? "افزودن" : "Add"} />
        )}
      </Cell>
      <Cell icon={<MailIcon width={19} height={19} />} label={fa ? "ایمیل" : "Email"} copy={email ? { done: copied === "email", run: () => copy("email", email), label: fa ? "کپی ایمیل" : "Copy email" } : undefined}>
        {/* Full address; if a phone is too narrow it breaks after the @, never mid-word */}
        <span dir="ltr" className="block text-[13px] font-semibold rtl:text-right">
          {email ? (
            <>
              {email.split("@")[0]}@<wbr />
              {email.split("@").slice(1).join("@")}
            </>
          ) : (
            "—"
          )}
        </span>
      </Cell>
      <Cell icon={<KeyGlyph />} label={fa ? "شناسه کاربری" : "User ID"} copy={{ done: copied === "id", run: () => copy("id", userId), label: fa ? "کپی شناسه" : "Copy user ID" }}>
        {/* The whole ID; on a narrow phone it continues on a second line, breaking only at a dash */}
        <span dir="ltr" className="block text-[12.5px] leading-5 font-semibold text-ink rtl:text-right">
          {userId}
        </span>
      </Cell>
    </section>
  );
}

function Cell({ icon, label, children, copy }: { icon: ReactNode; label: string; children: ReactNode; copy?: { done: boolean; run: () => void; label: string } }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 px-3 py-3.5">
      <div className="flex items-center gap-1.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-soft text-violet-deep">{icon}</span>
        <span className="min-w-0 flex-1 text-[13px] leading-5 whitespace-nowrap text-ink">{label}</span>
        {copy && (
          <button type="button" onClick={copy.run} aria-label={copy.label} title={copy.label} className={`grid size-7 shrink-0 place-items-center rounded-full transition active:scale-90 ${copy.done ? "bg-teal-mist text-teal-deep" : "text-ink-faint hover:text-ink"}`}>
            {copy.done ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
          </button>
        )}
      </div>
      {/* Short values line up under the label (past the icon); long ones (email, ID) use the whole cell */}
      <div className={`min-w-0 text-start text-ink ${copy ? "" : "ps-11"}`}>{children}</div>
    </div>
  );
}

function Add({ text }: { text: string }) {
  return (
    <Link href="/account/profile" className="text-[14px] font-semibold text-violet-deep">
      + {text}
    </Link>
  );
}

const svg = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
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
