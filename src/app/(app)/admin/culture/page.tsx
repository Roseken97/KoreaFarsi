import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { listCultureAdmin } from "@/lib/culture/admin-actions";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { CultureAdmin } from "./CultureAdmin";

export const metadata: Metadata = { title: "HaruKorea Culture", robots: { index: false } };

/** Internal page: culture videos (with subtitles and chapters), channels and playlists shown at /korea-life/culture. */
export default async function CultureAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/culture");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const { ready, channels, videos, playlists } = await listCultureAdmin();
  return <Shell>{ready ? <CultureAdmin channels={channels} videos={videos} playlists={playlists} /> : <Notice tone="error">The culture tables don&apos;t exist yet. Run supabase/migrations/0050_culture.sql in the Supabase SQL editor, then reload.</Notice>}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="culture" />
      <h1 className="font-display text-3xl font-semibold">HaruKorea Culture</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Culture videos (history, heritage, traditions, arts & media, cuisine, modern life) with subtitles, chapters, channels and playlists.</p>
      {children}
    </div>
  );
}
