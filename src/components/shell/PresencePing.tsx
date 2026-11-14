"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const EVERY_MS = 60_000;

/**
 * Tells the server "this signed-in user is here" about once a minute while a page is open and visible, so admins
 * can see who's online. Signed-out visitors send nothing; a hidden tab stops pinging.
 */
export function PresencePing() {
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    let last = 0;
    let signedIn = false;

    const ping = () => {
      if (!signedIn || document.visibilityState !== "visible" || Date.now() - last < EVERY_MS - 5_000) return;
      last = Date.now();
      void supabase.rpc("touch_presence").then(
        () => {},
        () => {},
      );
    };

    void supabase.auth.getSession().then(({ data }) => {
      signedIn = !!data.session;
      ping();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      signedIn = !!session;
      if (signedIn) ping();
    });
    const timer = setInterval(ping, EVERY_MS);
    const onVisible = () => ping();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      sub.subscription.unsubscribe();
    };
  }, []);
  return null;
}
