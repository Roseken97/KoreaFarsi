import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getAdminUser } from "@/lib/admin";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { listCouponsAdmin, saveCoupon, deleteCoupon } from "@/lib/store-coupons/admin-actions";

export const metadata: Metadata = { title: "Discounts & coupons", robots: { index: false } };

export default async function DiscountsPage() {
  if (!isSupabaseConfigured || !hasServiceRole()) return <Shell><Notice>Supabase service role is not configured.</Notice></Shell>;
  if (!(await getAdminUser())) return <Shell><Notice tone="error">Only KoreaFarsi admins can manage discounts.</Notice></Shell>;
  const coupons = await listCouponsAdmin();
  return <Shell><form action={saveCoupon} className="mb-8 grid gap-4 rounded-card bg-surface p-5 shadow-soft sm:grid-cols-2">
    <h2 className="sm:col-span-2 font-display text-xl font-semibold">New discount coupon</h2>
    <label className="grid gap-1 text-sm">Code<input name="code" required placeholder="WELCOME20" className="rounded-field border border-line bg-white px-3 py-2" /></label>
    <label className="grid gap-1 text-sm">Type<select name="discount_mode" className="rounded-field border border-line bg-white px-3 py-2"><option value="coupon">User enters a code</option><option value="automatic">Automatic promotion</option></select></label>
    <label className="grid gap-1 text-sm">Scope<select name="scope" className="rounded-field border border-line bg-white px-3 py-2"><option value="all">All courses and products</option><option value="products">Selected products/courses</option><option value="mini">Mini assistant plans</option></select></label>
    <label className="grid gap-1 text-sm sm:col-span-2">Selected slugs (comma separated)<input name="target_slugs" placeholder="course-a, course-b, mini-plus" className="rounded-field border border-line bg-white px-3 py-2" /></label>
    <label className="grid gap-1 text-sm">Percent discount<input name="discount_percent" type="number" min="1" max="100" placeholder="20" className="rounded-field border border-line bg-white px-3 py-2" /></label>
    <label className="grid gap-1 text-sm">Fixed discount (Toman)<input name="discount_toman" type="number" min="1" placeholder="100000" className="rounded-field border border-line bg-white px-3 py-2" /></label>
    <label className="grid gap-1 text-sm">Maximum uses<input name="max_redemptions" type="number" min="1" placeholder="Unlimited" className="rounded-field border border-line bg-white px-3 py-2" /></label>
    <label className="grid gap-1 text-sm">Starts at<input name="starts_at" type="datetime-local" className="rounded-field border border-line bg-white px-3 py-2" /></label>
    <label className="grid gap-1 text-sm">Ends at<input name="ends_at" type="datetime-local" className="rounded-field border border-line bg-white px-3 py-2" /></label>
    <label className="flex items-center gap-2 text-sm"><input name="active" type="checkbox" defaultChecked /> Active</label>
    <button className="rounded-full bg-violet px-5 py-2 font-semibold text-white sm:col-span-2 sm:w-fit" type="submit">Save coupon</button>
  </form><section className="rounded-card bg-surface p-5 shadow-soft"><h2 className="mb-4 font-display text-xl font-semibold">Coupons</h2>{coupons.length===0?<p className="text-sm text-ink-soft">No coupons yet.</p>:<div className="grid gap-3">{coupons.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3"><div><strong>{c.code}</strong><p className="text-xs text-ink-soft">{c.discount_mode === "automatic" ? "Automatic" : "Code"} · {c.scope} · {c.discount_percent ? `${c.discount_percent}% off` : `${c.discount_toman} Toman off`} · {c.redemption_count}{c.max_redemptions ? `/${c.max_redemptions}` : " uses"}</p></div><form action={deleteCoupon}><input type="hidden" name="id" value={c.id}/><button className="text-sm text-danger" type="submit">Delete</button></form></div>)}</div>}</section></Shell>;
}

function Shell({ children }: { children: React.ReactNode }) { return <div className="animate-fade-up max-w-3xl"><AdminNav active="discounts"/><h1 className="font-display text-3xl font-semibold">Discounts & coupons</h1><p className="mb-6 mt-1 text-sm text-ink-soft">Manage store-wide coupon codes separately from products and courses.</p>{children}</div>; }
