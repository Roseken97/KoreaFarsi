import type { Metadata } from "next";
import { safeNext } from "@/lib/auth/validation";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";
import { getMessages } from "@/lib/i18n/server";
import { LoginForm } from "./LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.login.metaTitle };
}

export default async function LoginPage(props: PageProps<"/auth/login">) {
  const [{ next, error }, images, videos] = await Promise.all([props.searchParams, getCardImages(), getCardVideos()]);
  return (
    <LoginForm
      next={safeNext(typeof next === "string" ? next : null)}
      callbackFailed={error === "callback"}
      otherDevice={error === "other_device"}
      image={images["auth.login"]}
      video={videos["auth.login"]}
    />
  );
}
