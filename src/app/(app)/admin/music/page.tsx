import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { listMusicAdmin } from "@/lib/music/admin-actions";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { MusicAdmin } from "./MusicAdmin";

export const metadata: Metadata = { title: "HaruKorea Music", robots: { index: false } };

/** Internal page: songs (audio, cover, timed lyrics with Persian translation) and playlists for /korea-life/music. */
export default async function MusicAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/music");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const { ready, tracks, playlists } = await listMusicAdmin();
  return (
    <Shell>
      {ready ? (
        <MusicAdmin tracks={tracks} playlists={playlists} />
      ) : (
        <Notice tone="error">The music tables don&apos;t exist yet. Run supabase/migrations/0043_music.sql in the Supabase SQL editor, then reload.</Notice>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="music" />
      <h1 className="font-display text-3xl font-semibold">HaruKorea Music</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Songs with Korean lyrics and Persian translation, and playlists, shown at /korea-life/music.</p>
      {children}
    </div>
  );
}
