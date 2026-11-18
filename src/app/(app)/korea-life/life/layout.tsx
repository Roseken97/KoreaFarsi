import { SectionGate } from "@/components/locks/SectionGate";
import { SectionTheme } from "@/components/theme/SectionTheme";
import { LifeProvider } from "@/components/life/LifeProvider";
import { getLifeData } from "@/lib/life/queries";

/** The life section shares its videos, playlists and this learner's likes, saves, follows and own playlists. */
async function LifeLayout({ children }: LayoutProps<"/korea-life/life">) {
  const data = await getLifeData();
  return (
    <SectionTheme>
      <LifeProvider data={data}>{children}</LifeProvider>
    </SectionTheme>
  );
}

/** Lockable from Admin → Section locks (on its own, or with the whole of HaruKorea). */
export default function GatedLayout(props: LayoutProps<"/korea-life/life">) {
  return (
    <SectionGate section="hk-life">
      <LifeLayout {...props} />
    </SectionGate>
  );
}
