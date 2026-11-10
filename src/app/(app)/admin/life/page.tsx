import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { listLifeAdmin } from "@/lib/life/admin-actions";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { LifeAdmin } from "./LifeAdmin";

export const metadata: Metadata = { title: "HaruKorea Life", robots: { index: false } };

/** Internal page: life-in-Korea videos, articles, channels and playlists shown at /korea-life/life. */
export default async function LifeAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/life");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const { ready, channels, videos, playlists, articles } = await listLifeAdmin();
  return <Shell>{ready ? <LifeAdmin channels={channels} videos={videos} playlists={playlists} articles={articles} /> : <Notice tone="error">The life tables don&apos;t exist yet. Run supabase/migrations/0051_life.sql in the Supabase SQL editor, then reload.</Notice>}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="life" />
      <h1 className="font-display text-3xl font-semibold">HaruKorea Life</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Living in Korea: videos (with subtitles, chapters and source links), articles, channels and playlists.</p>
      {children}
    </div>
  );
}
