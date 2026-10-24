import type { Metadata } from "next";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getApprovalQueue } from "@/lib/users/admin";
import { appAdminAccess } from "../../guard";
import { QueueView } from "./QueueView";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.usersAdmin.queue.title, robots: { index: false } };
}

/** Approval queue: purchase requests waiting for payment approval and accounts with an unconfirmed email. */
export default async function UsersQueuePage() {
  const [{ m }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/users/queue")]);
  if (access !== "ok") {
    return <Notice tone={access === "forbidden" ? "error" : undefined}>{access === "forbidden" ? m.usersAdmin.forbidden : m.usersAdmin.notConfigured}</Notice>;
  }
  const queue = await getApprovalQueue(supabaseAdmin()!);
  return <QueueView queue={queue} />;
}
