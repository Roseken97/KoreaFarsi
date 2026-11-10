import { SectionTheme } from "@/components/theme/SectionTheme";
import { TravelProvider } from "@/components/travel/TravelProvider";
import { getTravelData } from "@/lib/travel/queries";

/** The travel section shares its videos, destinations, guides and this learner's likes, saves and trip plans. */
export default async function TravelLayout({ children }: LayoutProps<"/korea-life/travel">) {
  const data = await getTravelData();
  return (
    <SectionTheme>
      <TravelProvider data={data}>{children}</TravelProvider>
    </SectionTheme>
  );
}
