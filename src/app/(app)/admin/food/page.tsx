import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { listFoodAdmin } from "@/lib/food/admin-actions";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { FoodAdmin } from "./FoodAdmin";

export const metadata: Metadata = { title: "HaruKorea Food", robots: { index: false } };

/** Internal page: food videos (with subtitles), channels, topics and playlists shown at /korea-life/food. */
export default async function FoodAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/food");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const { ready, channels, topics, videos, playlists } = await listFoodAdmin();
  return <Shell>{ready ? <FoodAdmin channels={channels} topics={topics} videos={videos} playlists={playlists} /> : <Notice tone="error">The food tables don&apos;t exist yet. Run supabase/migrations/0047_food.sql in the Supabase SQL editor, then reload.</Notice>}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="food" />
      <h1 className="font-display text-3xl font-semibold">HaruKorea Food</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Food videos (mukbang, recipes, desserts, reviews) with subtitles, channels, topics and playlists.</p>
      {children}
    </div>
  );
}
