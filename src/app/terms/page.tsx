import { LegalPage, legalMetadata } from "@/components/site/LegalPage";

export const generateMetadata = () => legalMetadata("terms");

export default function Page() {
  return <LegalPage kind="terms" />;
}
