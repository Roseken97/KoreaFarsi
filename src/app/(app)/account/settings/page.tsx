import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";
import { SettingsGroup, SettingsIntro, SettingsRow } from "./SettingsDesign";
import { SoundsToggle } from "./SoundsToggle";
import "./settings-design.css";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.settingsPage.title };
}

/** Keep the existing active preferences and explicitly label future features. */
export default async function SettingsPage() {
  const { m, locale } = await getMessages();
  const fa = locale !== "en";
  const t = m.account.settingsPage;

  return (
    <div className="animate-fade-up kf-settings-page">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <div className="kf-settings-stack">
        <SettingsIntro title={fa ? "تجربهٔ یادگیری تو" : "Your learning experience"} body={fa ? "تنظیمات کوریافارسی رو مطابق سلیقه‌ات مدیریت کن." : "Manage KoreaFarsi to suit your preferences."} />
        <SettingsGroup title={fa ? "تنظیمات عمومی" : "General"}>
          <SettingsRow kind="language" href="/account/language" title={m.account.items.language.title} body={fa ? "فارسی" : "English"} />
          <SoundsToggle />
        </SettingsGroup>
        <SettingsGroup title={fa ? "شخصی‌سازی و حریم خصوصی" : "Personalization & privacy"}>
          <SettingsRow kind="notifications" {...t.notifications} badge={m.account.soonBadge} />
          <SettingsRow kind="appearance" {...t.appearance} badge={m.account.soonBadge} />
          <SettingsRow kind="privacy" {...t.privacy} badge={m.account.soonBadge} />
        </SettingsGroup>
        <SettingsGroup title={fa ? "مدیریت حساب" : "Account management"}>
          <SettingsRow
            kind="delete"
            href="/account/delete"
            title={fa ? "حذف حساب کاربری" : "Delete account"}
            body={fa ? "پاک کردن همیشگی حساب و همه‌ی اطلاعات آن" : "Permanently remove your account and its data"}
          />
        </SettingsGroup>
      </div>
    </div>
  );
}
