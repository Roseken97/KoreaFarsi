import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { listAiPracticeAdmin } from "@/lib/ai-modes/admin-actions";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { AiPracticeAdmin } from "./AiPracticeAdmin";

export const metadata: Metadata = { title: "AI practice", robots: { index: false } };

/** Internal page: the AI Hub practice content: shadowing, listening, speaking and grammar. */
export default async function AiPracticeAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/ai-practice");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const { ready, shadow, listen, speak, grammar } = await listAiPracticeAdmin();
  return <Shell>{ready ? <AiPracticeAdmin shadow={shadow} listen={listen} speak={speak} grammar={grammar} /> : <Notice tone="error">The AI practice tables don&apos;t exist yet. Run supabase/migrations/0053_shadowing.sql and 0054_ai_practice.sql in the Supabase SQL editor, then reload.</Notice>}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="aipractice" />
      <h1 className="font-display text-3xl font-semibold">AI practice</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Lessons and exercises for the AI Hub: shadowing, listening, speaking and grammar.</p>
      {children}
    </div>
  );
}
