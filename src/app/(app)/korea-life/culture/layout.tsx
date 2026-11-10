import { SectionTheme } from "@/components/theme/SectionTheme";
import { CultureProvider } from "@/components/culture/CultureProvider";
import { getCultureData } from "@/lib/culture/queries";

/** The culture section shares its videos, playlists and this learner's likes, saves, follows and own playlists. */
export default async function CultureLayout({ children }: LayoutProps<"/korea-life/culture">) {
  const data = await getCultureData();
  return (
    <SectionTheme>
      <CultureProvider data={data}>{children}</CultureProvider>
    </SectionTheme>
  );
}
