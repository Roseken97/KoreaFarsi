import { SectionTheme } from "@/components/theme/SectionTheme";
import { LifeProvider } from "@/components/life/LifeProvider";
import { getLifeData } from "@/lib/life/queries";

/** The life section shares its videos, playlists and this learner's likes, saves, follows and own playlists. */
export default async function LifeLayout({ children }: LayoutProps<"/korea-life/life">) {
  const data = await getLifeData();
  return (
    <SectionTheme>
      <LifeProvider data={data}>{children}</LifeProvider>
    </SectionTheme>
  );
}
