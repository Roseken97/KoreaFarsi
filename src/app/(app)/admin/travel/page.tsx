import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { listTravelAdmin } from "@/lib/travel/admin-actions";
import { TravelAdmin } from "./TravelAdmin";

export const metadata: Metadata = { title: "HaruKorea Travel", robots: { index: false } };

/** Internal page: travel videos (subtitles, chapters, map spot), destinations, channels, written guides and suggested trips. */
export default async function TravelAdminPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) {
    return (
      <Shell>
        <Notice>Supabase isn&apos;t configured yet.</Notice>
      </Shell>
    );
  }
  if (!(await getCurrentUser())) redirect("/auth/login?next=/admin/travel");
  if (!(await getAdminUser())) {
    return (
      <Shell>
        <Notice tone="error">This page is only available to KoreaFarsi admins.</Notice>
      </Shell>
    );
  }
  const data = await listTravelAdmin();
  return <Shell>{data.ready ? <TravelAdmin {...data} /> : <Notice tone="error">The travel tables don&apos;t exist yet. Run supabase/migrations/0049_travel.sql in the Supabase SQL editor, then reload.</Notice>}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-up max-w-3xl">
      <AdminNav active="travel" />
      <h1 className="font-display text-3xl font-semibold">HaruKorea Travel</h1>
      <p className="mt-1 mb-6 text-sm text-ink-soft">Travel videos, destinations, channels, written guides and suggested trips shown at /korea-life/travel.</p>
      {children}
    </div>
  );
}
