import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { WelcomeIntro } from "./WelcomeIntro";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.welcome.title };
}

/** Sign-in entry: the film with Create account, Log in and Google glass buttons beneath the middle. */
export default function WelcomePage() {
  return <WelcomeIntro />;
}
