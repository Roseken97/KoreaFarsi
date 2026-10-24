"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { useI18n } from "@/lib/i18n/client";
import type { TicketCategory } from "@/lib/tickets/types";
import { sendTicketToUser } from "../actions";

const CATEGORIES: TicketCategory[] = ["account", "billing", "courses", "technical", "other"];

export function SendTicketForm({ userId }: { userId: string }) {
  const { m } = useI18n();
  const t = m.usersAdmin.sendTicket;
  const [category, setCategory] = useState<TicketCategory>("account");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const result = await sendTicketToUser(userId, category, subject, message).catch(() => ({ ok: false, error: "generic" }) as const);
      if (result.ok) {
        setFeedback({ tone: "success", text: t.sent });
        setSubject("");
        setMessage("");
      } else {
        setFeedback({ tone: "error", text: t.errors[result.error] });
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-soft">
      <div>
        <h2 className="font-display text-lg font-semibold">{t.title}</h2>
        <p className="mt-0.5 text-[13px] text-ink-soft">{t.hint}</p>
      </div>
      {feedback && <Notice tone={feedback.tone === "error" ? "error" : undefined}>{feedback.text}</Notice>}
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        {t.category}
        <select value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)} className="h-12 rounded-field border border-line bg-surface px-4 text-[15px]">
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {m.usersAdmin.categories[c]}
            </option>
          ))}
        </select>
      </label>
      <Field label={t.subject} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        {t.message}
        <textarea
          rows={5}
          maxLength={4000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="rounded-field border border-line bg-surface px-4 py-3 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15"
        />
      </label>
      <Button type="submit" loading={pending}>
        {t.send}
      </Button>
    </form>
  );
}
