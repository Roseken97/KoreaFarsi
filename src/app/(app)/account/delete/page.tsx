import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { isAdminEmail } from "@/lib/admin";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/server";
import { DeleteAccountForm } from "./DeleteAccountForm";

export const metadata: Metadata = { title: "Delete account", robots: NOINDEX };

/** Account → Settings → Delete account: what goes, and a confirmation by typing the account's email. */
export default async function DeleteAccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/account/delete");
  const { m, locale } = await getMessages();
  const fa = locale !== "en";
  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={fa ? "حذف حساب کاربری" : "Delete account"} backHref="/account/settings" backLabel={m.account.settingsPage.title} />
      <DeleteAccountForm fa={fa} email={user.email ?? ""} admin={isAdminEmail(user.email)} />
    </div>
  );
}
