"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Notice } from "@/components/ui/Notice";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { deleteRelease, saveRelease, setReleasePublished, type ReleaseInput, type ReleaseResult } from "@/lib/updates/admin-actions";
import type { AppRelease } from "@/lib/updates/types";

type Feedback = { tone: "error" | "success"; text: string } | null;

const btn = "rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream-deep disabled:opacity-50";
const primary = "rounded-full bg-violet px-5 py-2 text-sm font-semibold text-white transition hover:bg-violet-deep disabled:opacity-50";
const field = "w-full rounded-field border border-line bg-white px-4 py-2.5 text-sm";

/** "1.4.2" → "1.5.0"; anything else gets ".1" appended. Only a suggestion for the form. */
function nextVersion(latest: string | undefined) {
  if (!latest) return "1.0.0";
  const parts = latest.split(".").map((p) => Number(p));
  if (parts.length === 3 && parts.every(Number.isFinite)) return `${parts[0]}.${parts[1] + 1}.0`;
  return `${latest}.1`;
}

const emptyForm = (version: string): ReleaseInput => ({ version, title: "", title_en: "", notes: "", notes_en: "", mandatory: false });

export function UpdatesAdmin({ releases }: { releases: AppRelease[] }) {
  const { m, locale } = useI18n();
  const t = m.appUpdates.admin;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [form, setForm] = useState<ReleaseInput>(() => emptyForm(nextVersion(releases[0]?.version)));
  const editing = Boolean(form.id);
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US");

  function run(action: () => Promise<ReleaseResult>, confirmText?: string, after?: () => void) {
    if (confirmText && !window.confirm(confirmText)) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "generic" }) as const);
      if (result.ok) {
        setFeedback({ tone: "success", text: t.saved });
        after?.();
        router.refresh();
      } else {
        setFeedback({ tone: "error", text: t.errors[result.error] });
      }
    });
  }

  const set = <K extends keyof ReleaseInput>(key: K, value: ReleaseInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">{editing ? fmt(t.editTitle, { version: form.version }) : t.newTitle}</h2>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-ink-soft">{t.version}</span>
          <input value={form.version} onChange={(e) => set("version", e.target.value)} maxLength={40} className={field} dir="ltr" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-ink-soft">{t.titleFa}</span>
            <input value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={160} className={field} dir="rtl" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-ink-soft">{t.titleEn}</span>
            <input value={form.title_en} onChange={(e) => set("title_en", e.target.value)} maxLength={160} className={field} dir="ltr" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-ink-soft">{t.notesFa}</span>
            <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} maxLength={4000} rows={5} className={field} dir="rtl" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-ink-soft">{t.notesEn}</span>
            <textarea value={form.notes_en} onChange={(e) => set("notes_en", e.target.value)} maxLength={4000} rows={5} className={field} dir="ltr" />
          </label>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={form.mandatory} onChange={(e) => set("mandatory", e.target.checked)} className="size-4 accent-ink" />
          {t.mandatory}
        </label>
        {feedback && <Notice tone={feedback.tone === "error" ? "error" : undefined}>{feedback.text}</Notice>}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={primary}
            disabled={pending || !form.version.trim() || !form.title.trim()}
            onClick={() => run(() => saveRelease(form), undefined, () => setForm(emptyForm(nextVersion(editing ? releases[0]?.version : form.version))))}
          >
            {editing ? t.saveEdit : t.save}
          </button>
          {editing && (
            <button type="button" className={btn} disabled={pending} onClick={() => setForm(emptyForm(nextVersion(releases[0]?.version)))}>
              {t.cancel}
            </button>
          )}
        </div>
      </section>

      {releases.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {releases.map((r) => (
            <li key={r.id} className="rounded-card bg-surface p-4 shadow-soft">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-cream-deep px-2.5 py-0.5 font-semibold text-ink" dir="ltr">
                  {r.version}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 font-semibold ${r.is_published ? "bg-success-soft text-success" : "bg-line text-ink-soft"}`}>{r.is_published ? t.published : t.draft}</span>
                {r.mandatory && <span className="rounded-full bg-blush-soft px-2 py-0.5 font-semibold text-blush">{t.mandatoryTag}</span>}
                {r.is_published && r.published_at && <span className="text-ink-soft">{fmt(t.publishedOn, { date: date(r.published_at) })}</span>}
              </div>
              <p className="mt-2 font-semibold text-ink" dir="auto">
                {r.title}
              </p>
              {r.notes && (
                <p className="mt-1 text-sm leading-7 whitespace-pre-line text-ink-soft" dir="auto">
                  {r.notes}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {r.is_published ? (
                  <button type="button" className={btn} disabled={pending} onClick={() => run(() => setReleasePublished(r.id, false))}>
                    {t.unpublish}
                  </button>
                ) : (
                  <button type="button" className={primary} disabled={pending} onClick={() => run(() => setReleasePublished(r.id, true), fmt(t.confirmPublish, { version: r.version }))}>
                    {t.publish}
                  </button>
                )}
                <button
                  type="button"
                  className={btn}
                  disabled={pending}
                  onClick={() => setForm({ id: r.id, version: r.version, title: r.title, title_en: r.title_en ?? "", notes: r.notes, notes_en: r.notes_en ?? "", mandatory: r.mandatory })}
                >
                  {t.edit}
                </button>
                <button type="button" className="text-xs font-semibold text-danger disabled:opacity-50" disabled={pending} onClick={() => run(() => deleteRelease(r.id), fmt(t.confirmDelete, { version: r.version }))}>
                  {t.delete}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
