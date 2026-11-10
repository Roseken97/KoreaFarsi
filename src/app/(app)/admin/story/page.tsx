import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { listStoryAdmin } from "@/lib/story/admin-actions";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { StoryAdmin } from "./StoryAdmin";

export const metadata: Metadata = { title: "Korea Story", robots: { index: false } };

/** Internal page: Korea Story books, chapters (narration, timed text, 16:9 pages) shown at /korea-life/story. */
export default async function StoryAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/story");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const { ready, books, chapters } = await listStoryAdmin();
  return <Shell>{ready ? <StoryAdmin books={books} chapters={chapters} /> : <Notice tone="error">The Korea Story tables don&apos;t exist yet. Run supabase/migrations/0052_story.sql in the Supabase SQL editor, then reload.</Notice>}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="story" />
      <h1 className="font-display text-3xl font-semibold">Korea Story</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Books read aloud: each chapter has a narration, Korean/Persian text timed to it, and 16:9 pages that turn as it plays.</p>
      {children}
    </div>
  );
}
