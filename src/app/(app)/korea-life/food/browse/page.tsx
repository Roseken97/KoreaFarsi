import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.food.metaTitle, robots: { index: false } };
}

import { FoodBrowse } from "@/components/food/FoodViews";
import { FOOD_CATEGORIES, type FoodCategory } from "@/lib/food/types";

export default async function FoodBrowsePage({ searchParams }: PageProps<"/korea-life/food/browse">) {
  const p = await searchParams;
  const cat = (FOOD_CATEGORIES as readonly string[]).includes(String(p.cat)) ? (p.cat as FoodCategory) : null;
  return <FoodBrowse cat={cat} topic={typeof p.topic === "string" ? p.topic : null} q={typeof p.q === "string" ? p.q : null} />;
}
