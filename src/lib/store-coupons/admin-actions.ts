"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type Coupon = {
  id: string; code: string; discount_percent: number | null; discount_toman: number | null;
  active: boolean; starts_at: string | null; ends_at: string | null; max_redemptions: number | null; redemption_count: number;
  discount_mode: "automatic" | "coupon"; scope: "all" | "products" | "mini"; target_slugs: string[];
};

async function guard() { return (await getAdminUser()) ? supabaseAdmin() : null; }

export async function listCouponsAdmin(): Promise<Coupon[]> {
  const db = await guard(); if (!db) return [];
  const { data } = await db.from("store_coupons").select("*").order("created_at", { ascending: false });
  return (data ?? []) as Coupon[];
}

export async function saveCoupon(form: FormData) {
  const db = await guard(); if (!db) return;
  const id = String(form.get("id") ?? "").trim();
  const percent = String(form.get("discount_percent") ?? "").trim();
  const toman = String(form.get("discount_toman") ?? "").trim();
  const row = {
    code: String(form.get("code") ?? "").trim().toUpperCase(),
    discount_percent: percent ? Number(percent) : null,
    discount_toman: toman ? Number(toman) : null,
    active: form.get("active") === "on",
    starts_at: String(form.get("starts_at") ?? "").trim() || null,
    ends_at: String(form.get("ends_at") ?? "").trim() || null,
    max_redemptions: String(form.get("max_redemptions") ?? "").trim() ? Number(form.get("max_redemptions")) : null,
    discount_mode: String(form.get("discount_mode") ?? "coupon"),
    scope: String(form.get("scope") ?? "all"),
    target_slugs: String(form.get("target_slugs") ?? "").split(",").map((x) => x.trim()).filter(Boolean),
  };
  if (!row.code || (row.discount_percent === null) === (row.discount_toman === null)) return;
  const result = id ? await db.from("store_coupons").update(row).eq("id", id) : await db.from("store_coupons").insert(row);
  if (result.error) console.error("[admin/discounts] save:", result.error.message);
  revalidatePath("/admin/discounts");
}

export async function deleteCoupon(form: FormData) {
  const db = await guard(); if (!db) return;
  const id = String(form.get("id") ?? "");
  if (id) await db.from("store_coupons").delete().eq("id", id);
  revalidatePath("/admin/discounts");
}
