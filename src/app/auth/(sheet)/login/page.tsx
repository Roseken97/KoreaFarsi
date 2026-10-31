import type { Metadata } from "next";
import { safeNext } from "@/lib/auth/validation";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";
import { InstalledOnly } from "@/components/auth/InstalledOnly";
import { getMessages } from "@/lib/i18n/server";
import { requestInstallPromptMode } from "@/lib/shell";
import { LoginForm } from "./LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.login.metaTitle };
}

export default async function LoginPage(props: PageProps<"/auth/login">) {
  const [{ next, error }, images, videos, mode] = await Promise.all([props.searchParams, getCardImages(), getCardVideos(), requestInstallPromptMode()]);
  return (
    <InstalledOnly mode={mode}>
      <LoginForm
        next={safeNext(typeof next === "string" ? next : null)}
        callbackFailed={error === "callback"}
        otherDevice={error === "other_device"}
        image={images["auth.login"]}
        video={videos["auth.login"]}
      />
    </InstalledOnly>
  );
}
