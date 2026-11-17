import type { ReactNode } from "react";
import { SectionGate } from "@/components/locks/SectionGate";

/** Lockable from Admin → Section locks. */
export default function Layout({ children }: { children: ReactNode }) {
  return <SectionGate section="dictionary">{children}</SectionGate>;
}
