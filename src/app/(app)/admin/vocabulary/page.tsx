import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { aiReady } from "@/lib/ai/status";
import { listVocabLessons } from "@/lib/vocab/admin-actions";
import { VocabAdmin } from "./VocabAdmin";

export const metadata: Metadata = { title: "Vocabulary review", robots: { index: false } };
// An AI draft of a batch of words can take a few minutes.
export const maxDuration = 300;

/** Words of each lesson for the learners' vocabulary review: paste from the book → AI draft → edit → approve. */
export default async function VocabAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) return <Shell><Notice>Supabase isn&apos;t configured yet.</Notice></Shell>;
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/vocabulary");
  if (!(await getAdminUser())) return <Shell><Notice tone="error">This page is only available to KoreaFarsi admins.</Notice></Shell>;
  const [{ ready, lessons }, ai] = await Promise.all([listVocabLessons(), aiReady()]);
  return (
    <Shell>
      {ready ? <VocabAdmin lessons={lessons} ai={ai} /> : <Notice tone="error">The vocabulary tables don&apos;t exist yet. Run supabase/migrations/0057_vocab_review.sql in the Supabase SQL editor, then reload.</Notice>}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-4xl">
      <AdminNav active="vocabulary" />
      <h1 className="font-display text-3xl font-semibold">Vocabulary review</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">
        Pick a lesson, paste its words from your vocabulary book, and let AI draft the review content. Check and edit each word, then approve it. Learners review approved words after they finish the lesson.
      </p>
      {children}
    </div>
  );
}
