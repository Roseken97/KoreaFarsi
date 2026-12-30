import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";
import { LanguageOptions } from "./LanguageOptions";
import { SettingsIcon } from "../settings/SettingsDesign";
import "../settings/settings-design.css";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.languagePage.title };
}

export default async function LanguagePage() {
  const { m } = await getMessages();
  return (
    <div className="animate-fade-up kf-settings-page">
      <SubPageHeader title={m.account.languagePage.title} backHref="/account/settings" backLabel={m.account.settingsPage.title} />
      <div className="kf-settings-intro kf-settings-language-intro"><SettingsIcon kind="language" /><p>{m.account.languagePage.body}</p></div>
      <LanguageOptions />
    </div>
  );
}
