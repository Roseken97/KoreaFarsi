"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { PencilIcon } from "@/components/icons";
import { formatBirthDate } from "@/lib/profile/contact";

const faNum = (v: string | number) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

/**
 * Account → profile details, Telegram style: one card where each detail is its own row — the value, with a small
 * tag under it saying what it is — separated by thin lines. Tap a row to copy it. Missing details link to Edit.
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
    <section className="overflow-hidden rounded-card bg-surface shadow-soft">
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
        <h2 className="text-[13px] font-bold text-violet-deep">{fa ? "اطلاعات" : "Info"}</h2>
        <Link href="/account/profile" className="flex items-center gap-1.5 text-[12.5px] font-semibold text-violet-deep">
          <PencilIcon width={14} height={14} />
          {fa ? "ویرایش" : "Edit"}
        </Link>
      </div>
      <ul className="divide-y divide-line/70">
        {phone ? (
          <Row tag={fa ? "شماره تماس" : "Phone"} tone="bg-sage-soft text-teal-deep" onCopy={() => copy("phone", phone)} copied={copied === "phone"} fa={fa}>
            <span dir="ltr">{n(phone)}</span>
          </Row>
        ) : (
          <Missing href="/account/profile" text={fa ? "افزودن شماره تماس" : "Add phone number"} tag={fa ? "شماره تماس" : "Phone"} />
        )}
        {birthDate ? (
          <Row tag={fa ? "تاریخ تولد" : "Birthday"} tone="bg-blush-soft text-blush" fa={fa}>
            {formatBirthDate(birthDate, fa)}
            {age !== null && <span className="ms-2 text-[13px] font-normal text-ink-soft">({fa ? `${n(age)} ساله` : `${age} years old`})</span>}
          </Row>
        ) : (
          <Missing href="/account/profile" text={fa ? "افزودن تاریخ تولد" : "Add birthday"} tag={fa ? "تاریخ تولد" : "Birthday"} />
        )}
        {email && (
          <Row tag={fa ? "ایمیل" : "Email"} tone="bg-indigo-soft text-indigo-deep" onCopy={() => copy("email", email)} copied={copied === "email"} fa={fa}>
            <span dir="ltr" className="break-all">
              {email}
            </span>
          </Row>
        )}
        <Row tag={fa ? "شناسه کاربری" : "User ID"} tone="bg-gold-soft text-gold-deep" onCopy={() => copy("id", userId)} copied={copied === "id"} fa={fa}>
          <span dir="ltr" className="block truncate text-[13px] font-medium">
            {userId}
          </span>
        </Row>
      </ul>
    </section>
  );
}

function Row({ children, tag, tone, onCopy, copied, fa }: { children: ReactNode; tag: string; tone: string; onCopy?: () => void; copied?: boolean; fa: boolean }) {
  const body = (
    <>
      <span className="block min-w-0 text-start text-[15.5px] font-semibold text-ink">{children}</span>
      <span className="mt-1.5 flex items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>{tag}</span>
        {copied && <span className="text-[11px] font-semibold text-teal-deep">{fa ? "کپی شد" : "Copied"}</span>}
      </span>
    </>
  );
  return (
    <li>
      {onCopy ? (
        <button type="button" onClick={onCopy} className="block w-full px-4 py-3 text-start transition hover:bg-cream/60 active:bg-cream">
          {body}
        </button>
      ) : (
        <div className="px-4 py-3">{body}</div>
      )}
    </li>
  );
}

function Missing({ href, text, tag }: { href: string; text: string; tag: string }) {
  return (
    <li>
      <Link href={href} className="block px-4 py-3 transition hover:bg-cream/60">
        <span className="block text-[15px] font-semibold text-violet-deep">+ {text}</span>
        <span className="mt-1.5 inline-block rounded-full bg-cream-deep px-2 py-0.5 text-[11px] font-bold text-ink-soft">{tag}</span>
      </Link>
    </li>
  );
}
