"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApprovedAccountIcon } from "./ApprovedAccountIcon";
import { createClient } from "@/lib/supabase/client";
import { resetOnboarding } from "@/lib/onboarding";

/** "Log Out" rendered as the last Account list row. */
export function SignOutRow({ label }: { label: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);
    await createClient().auth.signOut();
    resetOnboarding();
    router.replace("/onboarding");
    router.refresh();
  }

  return <button type="button" data-to="signout" className="row list-row disabled:opacity-60" onClick={signOut} disabled={loading}>
    <ApprovedAccountIcon name="signout" />
    <span className="row-copy"><strong>{label}</strong></span>
    <ApprovedAccountIcon name="chevron" className="chev" />
  </button>;
}
