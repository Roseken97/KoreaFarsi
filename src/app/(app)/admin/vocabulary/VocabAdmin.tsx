"use client";

import { useCallback, useEffect, useState } from "react";
import { CoverUpload } from "@/components/admin/MediaUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { addVocabManual, deleteVocabItem, draftLessonVocab, listLessonVocab, redraftVocabItem, saveVocabItem, setVocabStatus, type LessonOption } from "@/lib/vocab/admin-actions";
import type { VocabContent, VocabItemRow } from "@/lib/vocab/types";

type Status = { tone: "error" | "success"; text: string } | null;
const inputClass = "h-11 w-full rounded-field border border-line bg-surface px-3 text-[14px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const areaClass = "w-full rounded-field border border-line bg-surface px-3 py-2 text-[14px] leading-7 outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";

export function VocabAdmin({ lessons, ai }: { lessons: LessonOption[]; ai: boolean }) {
  const [lessonId, setLessonId] = useState(() => lessons.find((l) => l.drafts + l.approved > 0)?.id ?? lessons[0]?.id ?? "");
  const [items, setItems] = useState<VocabItemRow[] | null>(null);
  const [source, setSource] = useState("");
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [filter, setFilter] = useState<"all" | "draft" | "approved">("all");
  const lesson = lessons.find((l) => l.id === lessonId);

  const load = useCallback(async () => {
    if (!lessonId) return;
    setItems(await listLessonVocab(lessonId));
  }, [lessonId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function draft() {
    setBusy(true);
    setStatus(null);
    const r = await draftLessonVocab(lessonId, source);
    setBusy(false);
    if (!r.ok) return setStatus({ tone: "error", text: r.error });
    setStatus({
      tone: "success",
      text: `Drafted: ${r.added} new, ${r.updated} updated.${r.skipped.length ? ` Kept your edited/approved version of: ${r.skipped.join("، ")}.` : ""} Check each word below, then approve it.`,
    });
    setSource("");
    await load();
  }

  async function addByHand() {
    setBusy(true);
    setStatus(null);
    const r = await addVocabManual(lessonId, manual);
    setBusy(false);
    if (!r.ok) return setStatus({ tone: "error", text: r.error });
    setStatus({ tone: "success", text: `Added ${r.added} words.${r.skipped.length ? ` Already in this lesson: ${r.skipped.join("، ")}.` : ""} Fill in the rest in each word's card, then approve.` });
    setManual("");
    await load();
  }

  const drafts = (items ?? []).filter((i) => i.status === "draft");
  const shown = (items ?? []).filter((i) => filter === "all" || i.status === filter);
  const groups = new Map<string, LessonOption[]>();
  for (const l of lessons) groups.set(`${l.course} › ${l.unit}`, [...(groups.get(`${l.course} › ${l.unit}`) ?? []), l]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-soft">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Lesson
          <select value={lessonId} onChange={(e) => setLessonId(e.target.value)} className={inputClass} dir="auto">
            {[...groups].map(([g, ls]) => (
              <optgroup key={g} label={g}>
                {ls.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} {l.drafts + l.approved ? `(${l.approved} approved, ${l.drafts} draft)` : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {lesson && (
          <p className="text-[13px] text-ink-soft" dir="auto">
            {lesson.course} › {lesson.unit} › <b className="text-ink">{lesson.title}</b>
          </p>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Words from your vocabulary book
          <textarea
            rows={8}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            dir="auto"
            placeholder={"먹다 [먹따] — خوردن\n밥을 먹어요. — غذا می‌خورم.\n\n마시다 — نوشیدن\n…"}
            className={areaClass}
          />
          <span className="text-xs font-normal text-ink-faint">Paste the entries as they are in the book (word, meaning, pronunciation, examples). About 8–10 words at a time works best. The AI keeps your meanings and examples and only adds what is missing.</span>
        </label>
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
        {ai ? (
          <Button type="button" onClick={draft} loading={busy} disabled={!lessonId || !source.trim()} className="self-start">
            {busy ? "Drafting… (can take a minute)" : "Draft with AI"}
          </Button>
        ) : (
          <p className="rounded-field bg-amber-50 p-3 text-[13px] text-amber-900">
            AI drafting isn&apos;t active yet (the API key isn&apos;t working). It switches on by itself once it does — until then, add words by hand below.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">Add words by hand (no AI)</h2>
        <textarea rows={5} value={manual} onChange={(e) => setManual(e.target.value)} dir="auto" placeholder={"먹다 | خوردن | [먹따] | 밥을 먹어요. | غذا می‌خورم.\n학교 | مدرسه"} className={areaClass} />
        <span className="text-xs text-ink-faint">One word per line: Korean | Persian | pronunciation | example (Korean) | example (Persian). Only the first two are required.</span>
        <Button type="button" onClick={addByHand} loading={busy} disabled={!lessonId || !manual.trim()} className="self-start">
          Add words
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="me-auto font-display text-xl font-semibold" dir="auto">
            Words of «{lesson?.title}» ({items?.length ?? 0})
          </h2>
          {(["all", "draft", "approved"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${filter === f ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft"}`}>
              {f === "all" ? "All" : f === "draft" ? `Drafts (${drafts.length})` : "Approved"}
            </button>
          ))}
          {drafts.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                if (!confirm(`Approve all ${drafts.length} drafts? Learners will see them.`)) return;
                await setVocabStatus(drafts.map((d) => d.id), "approved");
                await load();
              }}
              className="rounded-full bg-teal px-3 py-1.5 text-xs font-semibold text-white"
            >
              Approve all drafts
            </button>
          )}
        </div>
        {items === null && <p className="text-sm text-ink-soft">Loading…</p>}
        {items?.length === 0 && <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No words yet for this lesson.</p>}
        <ul className="flex flex-col gap-3">
          {shown.map((it) => (
            <ItemEditor key={`${it.id}-${it.updated_at}`} item={it} ai={ai} reload={load} onStatus={setStatus} />
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ---------- one word ---------- */

const lines = (s: string) => s.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((p) => p.some(Boolean));

function ItemEditor({ item, ai, reload, onStatus }: { item: VocabItemRow; ai: boolean; reload: () => Promise<void>; onStatus: (s: Status) => void }) {
  const c = item.content;
  const [open, setOpen] = useState(false);
  const [ko, setKo] = useState(item.ko);
  const [f, setF] = useState<VocabContent>(c);
  const [forms, setForms] = useState(c.forms.map((x) => `${x.label} | ${x.ko}`).join("\n"));
  const [examples, setExamples] = useState(c.examples.map((x) => `${x.ko} | ${x.fa}`).join("\n"));
  const [colls, setColls] = useState(c.collocations.map((x) => `${x.ko} | ${x.fa} | ${x.example_ko} | ${x.example_fa}`).join("\n"));
  const [options, setOptions] = useState(c.transform.options.join("، "));
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof VocabContent>(k: K, v: VocabContent[K]) => setF((x) => ({ ...x, [k]: v }));
  const approved = item.status === "approved";

  async function save() {
    setSaving(true);
    const wasSource = (k: string, list: { ko: string; from_source: boolean }[]) => list.find((x) => x.ko === k)?.from_source ?? false;
    const content: VocabContent = {
      ...f,
      forms: lines(forms).map(([label = "", k = ""]) => ({ label, ko: k })),
      examples: lines(examples).map(([k = "", fa = ""]) => ({ ko: k, fa, from_source: wasSource(k, c.examples) })),
      collocations: lines(colls).map(([k = "", fa = "", ek = "", ef = ""]) => ({ ko: k, fa, example_ko: ek, example_fa: ef, from_source: wasSource(k, c.collocations) })),
      transform: { ...f.transform, options: options.split(/[،,]/).map((x) => x.trim()).filter(Boolean) },
    };
    const r = await saveVocabItem(item.id, ko, content);
    setSaving(false);
    onStatus(r.ok ? { tone: "success", text: `«${ko}» saved.` } : { tone: "error", text: "Couldn't save." });
    if (r.ok) await reload();
  }

  return (
    <li className={`rounded-card bg-surface shadow-soft ring-1 ${approved ? "ring-teal/40" : "ring-amber-300"}`}>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-3 text-start">
        <span lang="ko" className="font-display text-lg font-bold">{item.ko}</span>
        <span className="min-w-0 flex-1 truncate text-sm text-ink-soft" dir="rtl">{c.fa}</span>
        {c.flags.length > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{c.flags.length} to check</span>}
        {item.edited && <span className="text-[11px] text-ink-faint">edited</span>}
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${approved ? "bg-teal/15 text-teal-deep" : "bg-amber-100 text-amber-800"}`}>{approved ? "approved" : "draft"}</span>
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t border-line p-4">
          {c.flags.length > 0 && (
            <div className="rounded-field bg-amber-50 p-3 text-[13px] text-amber-900" dir="rtl">
              <b>برای بررسی:</b>
              <ul className="ms-4 list-disc">{c.flags.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Lbl t="Word (Korean)"><input value={ko} onChange={(e) => setKo(e.target.value)} lang="ko" className={inputClass} /></Lbl>
            <Lbl t="Meaning (Persian)"><input value={f.fa} onChange={(e) => set("fa", e.target.value)} dir="rtl" className={inputClass} /></Lbl>
            <Lbl t="Part of speech"><input value={f.pos} onChange={(e) => set("pos", e.target.value)} dir="rtl" className={inputClass} /></Lbl>
            <Lbl t="Pronunciation"><input value={f.pronunciation} onChange={(e) => set("pronunciation", e.target.value)} lang="ko" className={inputClass} /></Lbl>
            <Lbl t="Romanization"><input value={f.romanization} onChange={(e) => set("romanization", e.target.value)} dir="ltr" className={inputClass} /></Lbl>
            <Lbl t="Level"><input value={f.level} onChange={(e) => set("level", e.target.value)} dir="rtl" className={inputClass} /></Lbl>
          </div>
          <Lbl t="Forms — one per line: label | Korean"><textarea rows={3} value={forms} onChange={(e) => setForms(e.target.value)} dir="auto" className={areaClass} /></Lbl>
          <Lbl t="Examples — one per line: Korean | Persian"><textarea rows={3} value={examples} onChange={(e) => setExamples(e.target.value)} dir="auto" className={areaClass} /></Lbl>
          <Lbl t="Collocations — one per line: Korean | Persian | example Korean | example Persian"><textarea rows={4} value={colls} onChange={(e) => setColls(e.target.value)} dir="auto" className={areaClass} /></Lbl>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl t="Transform: sentence with ___"><input value={f.transform.sentence_ko} onChange={(e) => set("transform", { ...f.transform, sentence_ko: e.target.value })} lang="ko" className={inputClass} /></Lbl>
            <Lbl t="Transform: Persian meaning"><input value={f.transform.sentence_fa} onChange={(e) => set("transform", { ...f.transform, sentence_fa: e.target.value })} dir="rtl" className={inputClass} /></Lbl>
            <Lbl t="Transform: correct answer"><input value={f.transform.answer} onChange={(e) => set("transform", { ...f.transform, answer: e.target.value })} lang="ko" className={inputClass} /></Lbl>
            <Lbl t="Transform: options (comma-separated, include the answer)"><input value={options} onChange={(e) => setOptions(e.target.value)} dir="auto" className={inputClass} /></Lbl>
          </div>
          <Lbl t="Picture for the word card (optional — otherwise a default illustration)">
            <CoverUpload image={f.image_url || null} onImage={(u) => set("image_url", u ?? "")} folder="vocab" onError={(text) => onStatus({ tone: "error", text })} />
          </Lbl>
          <Lbl t="Create-a-sentence task (Persian)"><input value={f.create_prompt_fa} onChange={(e) => set("create_prompt_fa", e.target.value)} dir="rtl" className={inputClass} /></Lbl>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl t="Usage note (Persian, optional)"><textarea rows={2} value={f.notes_fa} onChange={(e) => set("notes_fa", e.target.value)} dir="rtl" className={areaClass} /></Lbl>
            <Lbl t="Common mistake (Persian, optional)"><textarea rows={2} value={f.mistake_fa} onChange={(e) => set("mistake_fa", e.target.value)} dir="rtl" className={areaClass} /></Lbl>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={save} loading={saving} className="h-10 px-5 text-sm">Save</Button>
            <button
              type="button"
              onClick={async () => {
                await setVocabStatus([item.id], approved ? "draft" : "approved");
                await reload();
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${approved ? "border border-line" : "bg-teal text-white"}`}
            >
              {approved ? "Back to draft" : "Approve"}
            </button>
            {ai && <button
              type="button"
              onClick={async () => {
                if (!confirm(item.edited ? "Make a new AI draft? Your edits to this word will be replaced." : "Make a new AI draft of this word?")) return;
                onStatus({ tone: "success", text: `Drafting «${item.ko}»…` });
                const r = await redraftVocabItem(item.id);
                onStatus(r.ok ? { tone: "success", text: `New draft of «${item.ko}».` } : { tone: "error", text: r.error });
                await reload();
              }}
              className="rounded-full border border-line px-4 py-2 text-sm"
            >
              New AI draft
            </button>}
            <button
              type="button"
              aria-label="Delete"
              onClick={async () => {
                if (!confirm(`Delete «${item.ko}»? Learners' review history for it is removed too.`)) return;
                await deleteVocabItem(item.id);
                await reload();
              }}
              className="ms-auto grid size-9 place-items-center rounded-full text-ink-faint hover:text-danger"
            >
              <TrashIcon width={16} height={16} />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function Lbl({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-[12.5px] font-medium text-ink-soft">
      {t}
      {children}
    </label>
  );
}
