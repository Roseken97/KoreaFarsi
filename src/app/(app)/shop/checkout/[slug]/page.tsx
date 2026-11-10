import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ContactLinks } from "@/components/ContactLinks";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getProductBySlug } from "@/lib/bookstore/catalog";
import { isPurchasable } from "@/lib/bookstore/types";
import { getMessages } from "@/lib/i18n/server";
import { getProfile } from "@/lib/profile";
import { NOINDEX } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { CheckoutView } from "./CheckoutView";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.bookstore.checkout.metaTitle, robots: NOINDEX };
}

/** Single-product purchase page for courses: sign-in required, then a purchase request (no gateway yet; an admin grants access from /admin/orders). */
export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ m }, product] = await Promise.all([getMessages(), getProductBySlug(slug)]);
  if (!product || !isPurchasable(product)) notFound();
  // Books keep the format picker + cart on their product page.
  if (product.category !== "course" && product.category !== "podcast") redirect(`/bookstore/${slug}`);
  const successHref = product.category === "podcast" ? "/korea-life/podcast" : "/courses";

  let defaultName = "";
  if (isSupabaseConfigured) {
    const profile = await getProfile();
    if (!profile) redirect(`/auth/login?next=${encodeURIComponent(`/shop/checkout/${slug}`)}`);
    defaultName = profile.name ?? "";

    const supabase = await createClient();
    const { data: owned } = await supabase.from("user_library").select("id").eq("user_id", profile.user.id).eq("product_id", product.id).maybeSingle();
    if (owned && product.category === "podcast") {
      const { data: show } = await supabase.from("podcast_shows").select("id").eq("product_id", product.id).maybeSingle();
      if (show) redirect(`/korea-life/podcast/show/${show.id}`);
      const { data: ep } = await supabase.from("podcast_episodes").select("id").eq("product_id", product.id).maybeSingle();
      redirect(ep ? `/korea-life/podcast/episode/${ep.id}` : "/korea-life/podcast");
    }
    if (owned) {
      const { data: course } = await supabase.from("courses").select("slug").eq("product_id", product.id).maybeSingle();
      redirect(course ? `/courses/${course.slug}` : "/library");
    }
  }

  return (
    <div className="animate-fade-up max-w-2xl">
      <SubPageHeader title={m.bookstore.checkout.title} backHref="/shop/bookstore" backLabel={m.bookstore.shop.title} />
      <CheckoutView product={product} defaultName={defaultName} contactFallback={<ContactLinks m={m} />} successHref={successHref} />
    </div>
  );
}
