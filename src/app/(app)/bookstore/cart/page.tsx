import type { Metadata } from "next";
import { CartView } from "@/components/bookstore/CartView";
import { getProducts } from "@/lib/bookstore/catalog";
import { getMessages } from "@/lib/i18n/server";
import { listStorePlans } from "@/lib/bookstore/store-plans";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.bookstore.cart.metaTitle };
}

export default async function CartPage() {
  const [products, plans, user] = await Promise.all([getProducts(), listStorePlans(), isSupabaseConfigured ? getCurrentUser() : null]);
  let ownedIds:string[]=[];
  if(user){
    const supabase=await createClient();
    const {data}=await supabase.from("user_library").select("product_id").eq("user_id",user.id);
    ownedIds=(data??[]).map(row=>row.product_id);
  }
  return <CartView products={products} plans={plans} ownedIds={ownedIds} />;
}
