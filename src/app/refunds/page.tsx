import { LegalPage, legalMetadata } from "@/components/site/LegalPage";

export const generateMetadata = () => legalMetadata("refunds");

export default function Page() {
  return <LegalPage kind="refunds" />;
}
