import { LegalPage, legalMetadata } from "@/components/site/LegalPage";

export const generateMetadata = () => legalMetadata("ai-credit-policy");

export default function Page() {
  return <LegalPage kind="ai-credit-policy" />;
}
