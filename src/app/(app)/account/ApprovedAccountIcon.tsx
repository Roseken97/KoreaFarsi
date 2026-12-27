import { accountArt } from "./approvedAccountArt";

export function ApprovedAccountIcon({ name, className = "leading" }: { name: keyof typeof accountArt; className?: string }) {
  return <span aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: accountArt[name] }} />;
}
