import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { listPodcastAdmin } from "@/lib/podcast/admin-actions";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { PodcastsAdmin } from "./PodcastsAdmin";

export const metadata: Metadata = { title: "HaruKorea Podcast", robots: { index: false } };

/** Internal page: podcast episodes (free or premium), transcripts and playlists shown at /korea-life/podcast. */
export default async function PodcastsAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/podcasts");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const { ready, showsReady, shows, episodes, playlists, products } = await listPodcastAdmin();
  return (
    <Shell>
      {ready ? (
        <PodcastsAdmin shows={shows} showsReady={showsReady} episodes={episodes} playlists={playlists} products={products} />
      ) : (
        <Notice tone="error">The podcast tables don&apos;t exist yet. Run supabase/migrations/0045_podcasts.sql in the Supabase SQL editor, then reload.</Notice>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="podcasts" />
      <h1 className="font-display text-3xl font-semibold">HaruKorea Podcast</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Podcasts (shows) and their audio or video episodes, with transcripts, chapters and tags; free or premium (sold through a shop product); and playlists.</p>
      {children}
    </div>
  );
}
