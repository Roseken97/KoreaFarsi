import { SectionGate } from "@/components/locks/SectionGate";
import { SectionTheme } from "@/components/theme/SectionTheme";
import { TravelProvider } from "@/components/travel/TravelProvider";
import { getTravelData } from "@/lib/travel/queries";

/** The travel section shares its videos, destinations, guides and this learner's likes, saves and trip plans. */
async function TravelLayout({ children }: LayoutProps<"/korea-life/travel">) {
  const data = await getTravelData();
  return (
    <SectionTheme>
      <TravelProvider data={data}>{children}</TravelProvider>
    </SectionTheme>
  );
}

/** Lockable from Admin → Section locks (on its own, or with the whole of HaruKorea). */
export default function GatedLayout(props: LayoutProps<"/korea-life/travel">) {
  return (
    <SectionGate section="hk-travel">
      <TravelLayout {...props} />
    </SectionGate>
  );
}
