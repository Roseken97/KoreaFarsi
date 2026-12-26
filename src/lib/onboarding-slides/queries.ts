import "server-only";
import type { Locale } from "@/lib/i18n/config";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { defaultSlides } from "./defaults";
import { resolveOnboardingRows } from "./resolve-rows";
import type { OnboardingSlide, OnboardingSlideRow } from "./types";

/** Active slides in display order, in the learner's language; the code defaults when none are saved. */
export async function getOnboardingSlides(locale: Locale): Promise<OnboardingSlide[]> {
  if (!isSupabaseConfigured) return defaultSlides(locale);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("onboarding_slides")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) console.error("[onboarding] slides:", error.message);
  const rows = (data ?? []) as OnboardingSlideRow[];
  if (rows.length === 0) return defaultSlides(locale);

  return resolveOnboardingRows(rows, locale);
}
