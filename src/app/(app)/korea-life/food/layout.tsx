import { SectionGate } from "@/components/locks/SectionGate";
import { SectionTheme } from "@/components/theme/SectionTheme";
import { FoodProvider } from "@/components/food/FoodProvider";
import { getFoodData } from "@/lib/food/queries";

/** The food section shares its videos and this learner's likes, saves and subscriptions. */
async function FoodLayout({ children }: LayoutProps<"/korea-life/food">) {
  const data = await getFoodData();
  return (
    <SectionTheme>
      <FoodProvider data={data}>{children}</FoodProvider>
    </SectionTheme>
  );
}

/** Lockable from Admin → Section locks (on its own, or with the whole of HaruKorea). */
export default function GatedLayout(props: LayoutProps<"/korea-life/food">) {
  return (
    <SectionGate section="hk-food">
      <FoodLayout {...props} />
    </SectionGate>
  );
}
