"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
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
    <section className="grid grid-cols-2 overflow-hidden [&>*:nth-child(2)>div>span:first-child]:bg-sage-soft [&>*:nth-child(2)>div>span:first-child]:text-teal-deep [&>*:nth-child(3)>div>span:first-child]:bg-blush-soft [&>*:nth-child(3)>div>span:first-child]:text-blush [&>*:nth-child(4)>div>span:first-child]:bg-gold-soft [&>*:nth-child(4)>div>span:first-child]:text-gold-deep rounded-[24px] bg-surface px-1 shadow-soft [&>*:nth-child(2n)]:border-s [&>*:nth-child(2n)]:border-line/70 [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-line/70">
      <Cell icon={<UserIcon width={19} height={19} />} label={fa ? "سن" : "Age"}>
        {age !== null ? <span className="text-[16px] font-bold">{fa ? `${n(age)} سال` : `${age} years`}</span> : <Add text={fa ? "افزودن" : "Add"} />}
      </Cell>
      <Cell icon={<PhoneGlyph />} label={fa ? "شماره تماس" : "Phone"}>
        {phone ? (
          <span dir="ltr" className="text-[15px] font-bold">
            {n(phone)}
          </span>
        ) : (
          <Add text={fa ? "افزودن" : "Add"} />
        )}
      </Cell>
      <Cell icon={<MailIcon width={19} height={19} />} label={fa ? "ایمیل" : "Email"} copy={email ? { done: copied === "email", run: () => copy("email", email), label: fa ? "کپی ایمیل" : "Copy email" } : undefined}>
        <FitLine text={email || "—"} max={13} className="font-semibold" />
      </Cell>
      <Cell icon={<IdentityGlyph />} label={fa ? "شناسه کاربری" : "User ID"} copy={{ done: copied === "id", run: () => copy("id", userId), label: fa ? "کپی شناسه" : "Copy user ID" }}>
        <FitLine text={userId} max={12} className="font-semibold" />
      </Cell>
    </section>
  );
}

function Cell({ icon, label, children, copy }: { icon: ReactNode; label: string; children: ReactNode; copy?: { done: boolean; run: () => void; label: string } }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-2.5 py-2.5 min-[400px]:px-3">
      <div className="flex items-center gap-1.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-[10px] bg-indigo-soft text-violet-deep [&>svg]:size-[15px]">{icon}</span>
        <span className="min-w-0 flex-1 text-[13px] leading-5 whitespace-nowrap text-ink">{label}</span>
        {copy && (
          <button type="button" onClick={copy.run} aria-label={copy.label} title={copy.label} className={`grid size-6 shrink-0 place-items-center rounded-full transition active:scale-90 ${copy.done ? "bg-teal-mist text-teal-deep" : "text-ink-faint hover:text-ink"}`}>
            {copy.done ? <CheckIcon width={13} height={13} /> : <CopyIcon width={13} height={13} />}
          </button>
        )}
      </div>
      {/* Age and phone sit at the end of the cell (left in Persian); email and ID use the whole cell */}
      <div className={`min-w-0 text-ink ${copy ? "text-start" : "text-end"}`}>{children}</div>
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
function IdentityGlyph() {
  return (
    <svg {...svg}>
      <rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6 16q3-4 6 0m3-6h3m-3 4h3"/>
    </svg>
  );
}

/**
 * One line of left-to-right text (email, ID) that always fits its cell: it starts at `max` px and shrinks, down to
 * 7px, until it isn't wider than the space it has. Re-fits when the screen width changes.
 */
function FitLine({ text, max, className = "" }: { text: string; max: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(max);
  useLayoutEffect(() => {
    let current = max;
    const fit = () => {
      const b = box.current;
      const l = line.current;
      if (!b || !l) return;
      // Width the text would have at `max`, from its width at the size it has now.
      const natural = (l.scrollWidth / current) * max;
      const next = natural > b.clientWidth ? Math.max(7, Math.floor((max * b.clientWidth * 10) / natural) / 10) : max;
      if (Math.abs(next - current) >= 0.1) {
        current = next;
        setSize(next);
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (box.current) ro.observe(box.current);
    if (line.current) ro.observe(line.current);
    // The web font is wider than the fallback: fit again once it has loaded.
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [text, max]);
  return (
    <span ref={box} className="block min-w-0 overflow-hidden">
      <span ref={line} dir="ltr" className={`inline-block whitespace-nowrap text-ink ${className}`} style={{ fontSize: size }}>
        {text}
      </span>
    </span>
  );
}
