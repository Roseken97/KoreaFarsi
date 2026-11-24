import type { Metadata } from "next";
import { safeNext } from "@/lib/auth/validation";
import { getCardImages } from "@/lib/card-images/queries";
import { InstalledOnly } from "@/components/auth/InstalledOnly";
import { getMessages } from "@/lib/i18n/server";
import { requestInstallPromptMode } from "@/lib/shell";
import { SignupForm } from "./SignupForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.signup.metaTitle };
}

export default async function SignupPage(props: PageProps<"/auth/signup">) {
  const [{ next }, images, mode] = await Promise.all([props.searchParams, getCardImages(), requestInstallPromptMode()]);
  return (
    <InstalledOnly mode={mode}>
      <SignupForm next={safeNext(typeof next === "string" ? next : null)} image={images["auth.signup"]} />
    </InstalledOnly>
  );
}
