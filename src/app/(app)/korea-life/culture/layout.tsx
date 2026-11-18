import { SectionGate } from "@/components/locks/SectionGate";
import { SectionTheme } from "@/components/theme/SectionTheme";
import { CultureProvider } from "@/components/culture/CultureProvider";
import { getCultureData } from "@/lib/culture/queries";

/** The culture section shares its videos, playlists and this learner's likes, saves, follows and own playlists. */
async function CultureLayout({ children }: LayoutProps<"/korea-life/culture">) {
  const data = await getCultureData();
  return (
    <SectionTheme>
      <CultureProvider data={data}>{children}</CultureProvider>
    </SectionTheme>
  );
}

/** Lockable from Admin → Section locks (on its own, or with the whole of HaruKorea). */
export default function GatedLayout(props: LayoutProps<"/korea-life/culture">) {
  return (
    <SectionGate section="hk-culture">
      <CultureLayout {...props} />
    </SectionGate>
  );
}
