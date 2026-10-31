import { LaunchIntro } from "./LaunchIntro";

/**
 * The app's first screen (the PWA start_url): the film with Create account and Log in beneath it.
 * Nothing advances on its own; the buttons lead to the sign-up and log-in pages. Signed-in visitors
 * are sent to /home by the proxy (lib/supabase/proxy.ts).
 */
export default function LaunchPage() {
  return <LaunchIntro />;
}
