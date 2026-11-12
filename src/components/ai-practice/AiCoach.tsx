"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { useAiReady } from "./useAiReady";

type Issue = { said: string; should: string; tip: string };
type Voice = { score: number; summary: string; corrected: string; issues: Issue[]; next: string };

const COPY = {
  fa: { fix: "تصحیح صدا با AI", ask: "سؤال از AI", fixing: "در حال بررسی…", record: "اول جمله را ضبط کن، بعد تصحیح را بزن.", noSupport: "این مرورگر تشخیص گفتار ندارد. برای تصحیح صدا از Chrome (اندروید/دسکتاپ) استفاده کن.", nothing: "صدایی تشخیص داده نشد. دوباره و واضح‌تر بگو.", you: "شنیده شد", fixed: "صحیح", next: "قدم بعدی", placeholder: "سؤالت درباره‌ی همین جمله…", send: "بپرس", signIn: "برای استفاده از AI وارد حساب شو.", limit: "سهمیه‌ی امروز تمام شد.", error: "الان جواب نیامد. بعداً دوباره امتحان کن.", off: "AI هنوز فعال نشده.", scope: "AI فقط برای تصحیح صدا و پاسخ به سؤال درباره‌ی همین جمله است." },
  en: { fix: "Correct my voice", ask: "Ask AI", fixing: "Checking…", record: "Record the sentence first, then tap correct.", noSupport: "This browser has no speech recognition. Use Chrome (Android/desktop) for voice correction.", nothing: "No speech was detected. Try again, clearer.", you: "Heard", fixed: "Correct", next: "Next step", placeholder: "Your question about this sentence…", send: "Ask", signIn: "Sign in to use AI.", limit: "Today's limit is used up.", error: "No answer right now. Try again later.", off: "AI isn't enabled yet.", scope: "AI is only for correcting your voice and answering questions about this sentence." },
};

/** The only AI in Speaking and Shadowing: correct the learner's voice, or answer one question about the sentence. */
export function AiCoach({ context, target, situation, heard, speechSupported, signedIn, hasRecording }: { context: "shadow" | "speak"; target: string; situation?: string; heard: string; speechSupported: boolean; signedIn: boolean; hasRecording: boolean }) {
  const { locale } = useI18n();
  const c = locale === "en" ? COPY.en : COPY.fa;
  const [open, setOpen] = useState<"voice" | "ask" | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [voice, setVoice] = useState<Voice | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const aiOn = useAiReady();

  async function call(body: Record<string, unknown>) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ context, target, situation, ...body }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(res.status === 401 ? c.signIn : res.status === 429 ? c.limit : res.status === 503 ? c.off : c.error);
        return null;
      }
      return data as { kind: "voice"; feedback: Voice } | { kind: "answer"; text: string };
    } catch {
      setMsg(c.error);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function fixVoice() {
    setOpen("voice");
    setVoice(null);
    if (!signedIn) return setMsg(c.signIn);
    if (!hasRecording) return setMsg(c.record);
    if (!speechSupported) return setMsg(c.noSupport);
    if (!heard.trim()) return setMsg(c.nothing);
    const d = await call({ kind: "voice", heard });
    if (d?.kind === "voice") setVoice(d.feedback);
  }
  async function sendQuestion() {
    if (!q.trim() || busy) return;
    if (!signedIn) return setMsg(c.signIn);
    setAnswer(null);
    const d = await call({ kind: "question", question: q });
    if (d?.kind === "answer") setAnswer(d.text);
  }

  // Hidden until the AI is connected; appears by itself once it works.
  if (!aiOn) return null;
  const btn = "flex-1 rounded-2xl px-3 py-3 text-[14px] font-bold transition active:scale-95 disabled:opacity-50";
  return (
    <section className="mt-4 rounded-[26px] bg-white p-3 shadow-[0_10px_26px_-16px_rgba(60,30,120,0.4)] ring-1 ring-[#efeaf8]">
      <div className="flex gap-2">
        <button type="button" onClick={fixVoice} disabled={busy} className={`${btn} ${open === "voice" ? "bg-[#6a2fd6] text-white" : "bg-[#f3f0fb] text-[#1b1340]"}`}>
          {busy && open === "voice" ? c.fixing : c.fix}
        </button>
        <button type="button" onClick={() => { setOpen(open === "ask" ? null : "ask"); setMsg(null); }} disabled={busy} className={`${btn} ${open === "ask" ? "bg-[#6a2fd6] text-white" : "bg-[#f3f0fb] text-[#1b1340]"}`}>
          {c.ask}
        </button>
      </div>
      {msg && <p className="mt-2 px-1 text-[13px] text-[#6b6a80]">{msg}</p>}

      {open === "voice" && voice && (
        <div className="mt-3 space-y-2 px-1 text-[14px] text-[#1b1340]">
          <p className="text-[22px] font-extrabold text-[#6a2fd6]">{voice.score}<span className="text-[13px] font-semibold text-[#6b6a80]"> / 100</span></p>
          {voice.summary && <p>{voice.summary}</p>}
          <p className="text-[13px] text-[#6b6a80]">{c.you}: <span dir="auto" className="text-[#1b1340]">{heard}</span></p>
          {voice.corrected && <p className="text-[13px] text-[#6b6a80]">{c.fixed}: <b dir="auto" lang="ko" className="text-[#1b1340]">{voice.corrected}</b></p>}
          {voice.issues.map((i, k) => (
            <p key={k} className="rounded-xl bg-[#f8f6fd] px-3 py-2 text-[13px]"><span lang="ko" dir="auto">{i.said} → <b>{i.should}</b></span><br />{i.tip}</p>
          ))}
          {voice.next && <p className="text-[13px]"><b>{c.next}:</b> {voice.next}</p>}
        </div>
      )}

      {open === "ask" && (
        <div className="mt-3 px-1">
          <div className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && sendQuestion()} maxLength={400} placeholder={c.placeholder} dir="auto" className="min-w-0 flex-1 rounded-2xl bg-[#f3f0fb] px-3 py-2.5 text-[14px] text-[#1b1340] outline-none" />
            <button type="button" onClick={sendQuestion} disabled={busy || !q.trim()} className="rounded-2xl bg-[#6a2fd6] px-4 text-[14px] font-bold text-white disabled:opacity-50">{busy ? "…" : c.send}</button>
          </div>
          {answer && <p className="mt-2 whitespace-pre-wrap text-[14px] text-[#1b1340]" dir="auto">{answer}</p>}
          <p className="mt-2 text-[11px] text-[#a6a3b8]">{c.scope}</p>
        </div>
      )}
    </section>
  );
}
