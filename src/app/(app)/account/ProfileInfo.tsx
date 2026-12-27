"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { ApprovedAccountIcon } from "./ApprovedAccountIcon";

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
    <section className="pane account-details acc-raised">
      <Cell icon={<ApprovedAccountIcon name="age" />} label={fa ? "سن" : "Age"}>
        {age !== null ? <span className="font-semibold">{fa ? `${n(age)} سال` : `${age} years`}</span> : <Add text={fa ? "افزودن" : "Add"} />}
      </Cell>
      <Cell icon={<ApprovedAccountIcon name="phone" />} label={fa ? "شماره تماس" : "Phone"}>
        {phone ? (
          <span dir="ltr" className="font-semibold">
            {n(phone)}
          </span>
        ) : (
          <Add text={fa ? "افزودن" : "Add"} />
        )}
      </Cell>
      <Cell icon={<ApprovedAccountIcon name="email" />} label={fa ? "ایمیل" : "Email"} copy={email ? { done: copied === "email", run: () => copy("email", email), label: fa ? "کپی ایمیل" : "Copy email" } : undefined}>
        <FitLine text={email || "—"} max={11} className="font-semibold" />
      </Cell>
      <Cell icon={<ApprovedAccountIcon name="id" />} label={fa ? "شناسه کاربری" : "User ID"} copy={{ done: copied === "id", run: () => copy("id", userId), label: fa ? "کپی شناسه" : "Copy user ID" }}>
        <FitLine text={userId} max={11} className="font-semibold" />
      </Cell>
    </section>
  );
}

function Cell({ icon, label, children, copy }: { icon: ReactNode; label: string; children: ReactNode; copy?: { done: boolean; run: () => void; label: string } }) {
  return (
    <div>
      <div className="detail-head">{icon}<span>{label}</span></div>
      <div className="detail-value">
        {children}
        {copy && <button type="button" onClick={copy.run} aria-label={copy.label} title={copy.label} className="kf-info-copy">{copy.done ? <CheckIcon width={11} height={11} /> : <CopyIcon width={11} height={11} />}</button>}
      </div>
    </div>
  );
}

function Add({ text }: { text: string }) {
  return (
    <Link href="/account/profile" className="linklike">
      + {text}
    </Link>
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
