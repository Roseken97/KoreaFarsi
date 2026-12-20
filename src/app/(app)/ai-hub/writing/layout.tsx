import type { ReactNode } from "react";
import { SectionGate } from "@/components/locks/SectionGate";

export default function Layout({ children }: { children: ReactNode }) {
  return <SectionGate section="ai-writing">{children}</SectionGate>;
}
