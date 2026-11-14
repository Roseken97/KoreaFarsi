"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, PencilIcon } from "@/components/icons";
import { formatBirthDate } from "@/lib/profile/contact";

const faNum = (v: string | number) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

/**
 * Account → profile details, Telegram style: each detail on its own row — the value with a small coloured tag under
 * it — separated by thin lines. Phone and age share the first row as two cells; email and user ID have copy buttons.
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
    <section className="overflow-hidden rounded-card bg-surface shadow-soft">
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
        <h2 className="text-[13px] font-bold text-violet-deep">{fa ? "اطلاعات" : "Info"}</h2>
        <Link href="/account/profile" className="flex items-center gap-1.5 text-[12.5px] font-semibold text-violet-deep">
          <PencilIcon width={14} height={14} />
          {fa ? "ویرایش" : "Edit"}
        </Link>
      </div>
      <ul className="divide-y divide-line/70">
        {/* Phone | age */}
        <li className="grid grid-cols-[1fr_auto] [&>*:last-child]:border-s [&>*:last-child]:border-line/70">
          {phone ? (
            <Cell tag={fa ? "شماره تماس" : "Phone"} tone="bg-sage-soft text-teal-deep">
              <span dir="ltr">{n(phone)}</span>
            </Cell>
          ) : (
            <Missing text={fa ? "افزودن شماره تماس" : "Add phone number"} tag={fa ? "شماره تماس" : "Phone"} />
          )}
          {age !== null ? (
            <Cell tag={fa ? "سن" : "Age"} tone="bg-clay-soft text-clay-deep" narrow>
              {fa ? `${n(age)} سال` : `${age}`}
            </Cell>
          ) : (
            <Missing text={fa ? "سن" : "Age"} tag={fa ? "سن" : "Age"} narrow />
          )}
        </li>
        {birthDate ? (
          <li>
            <Cell tag={fa ? "تاریخ تولد" : "Birthday"} tone="bg-blush-soft text-blush">
              {formatBirthDate(birthDate, fa)}
            </Cell>
          </li>
        ) : (
          <li>
            <Missing text={fa ? "افزودن تاریخ تولد" : "Add birthday"} tag={fa ? "تاریخ تولد" : "Birthday"} />
          </li>
        )}
        {email && (
          <li>
            <Cell tag={fa ? "ایمیل" : "Email"} tone="bg-indigo-soft text-indigo-deep" action={<CopyButton done={copied === "email"} onClick={() => copy("email", email)} label={fa ? "کپی ایمیل" : "Copy email"} />}>
              <span dir="ltr" className="inline-block max-w-full truncate align-bottom">
                {email}
              </span>
            </Cell>
          </li>
        )}
        <li>
          <Cell tag={fa ? "شناسه کاربری" : "User ID"} tone="bg-gold-soft text-gold-deep" action={<CopyButton done={copied === "id"} onClick={() => copy("id", userId)} label={fa ? "کپی شناسه" : "Copy user ID"} />}>
            <span dir="ltr" className="inline-block max-w-full truncate align-bottom text-[13px] font-medium">
              {userId}
            </span>
          </Cell>
        </li>
      </ul>
    </section>
  );
}

function Cell({ children, tag, tone, action, narrow = false }: { children: ReactNode; tag: string; tone: string; action?: ReactNode; narrow?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 py-3 ${narrow ? "px-5" : "px-4"}`}>
      <div className="min-w-0 flex-1">
        <span className="block min-w-0 text-start text-[15.5px] font-semibold whitespace-nowrap text-ink">{children}</span>
        <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>{tag}</span>
      </div>
      {action}
    </div>
  );
}

function CopyButton({ onClick, done, label }: { onClick: () => void; done: boolean; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={`grid size-9 shrink-0 place-items-center rounded-full transition active:scale-90 ${done ? "bg-teal-mist text-teal-deep" : "bg-cream text-ink-soft hover:text-ink"}`}>
      {done ? <CheckIcon width={16} height={16} /> : <CopyIcon width={16} height={16} />}
    </button>
  );
}

function Missing({ text, tag, narrow = false }: { text: string; tag: string; narrow?: boolean }) {
  return (
    <Link href="/account/profile" className={`block py-3 transition hover:bg-cream/60 ${narrow ? "px-5" : "px-4"}`}>
      <span className="block text-[15px] font-semibold whitespace-nowrap text-violet-deep">+ {text}</span>
      <span className="mt-1.5 inline-block rounded-full bg-cream-deep px-2 py-0.5 text-[11px] font-bold text-ink-soft">{tag}</span>
    </Link>
  );
}
