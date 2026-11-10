import { SectionTheme } from "@/components/theme/SectionTheme";
import { FoodProvider } from "@/components/food/FoodProvider";
import { getFoodData } from "@/lib/food/queries";

/** The food section shares its videos and this learner's likes, saves and subscriptions. */
export default async function FoodLayout({ children }: LayoutProps<"/korea-life/food">) {
  const data = await getFoodData();
  return (
    <SectionTheme>
      <FoodProvider data={data}>{children}</FoodProvider>
    </SectionTheme>
  );
}
