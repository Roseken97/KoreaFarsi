import { chatStore } from "./store";

export type MiniCapability = "public_chat" | "conversation" | "writing_53" | "writing_54";
export const MINI_LIMITS = { writing_53: { max: 400, min: 200, target: 300 }, writing_54: { max: 800, min: 600, target: 700 } } as const;
export function writingCapability(question: "53" | "54"): "writing_53" | "writing_54" { return question === "53" ? "writing_53" : "writing_54"; }
export function writingCount(text: string) { return [...text].length; }
export function validateWriting(text: string, question: "53" | "54") {
  const count = writingCount(text); const rule = MINI_LIMITS[writingCapability(question)];
  return { count, accepted: count <= rule.max, inExamRange: count >= rule.min && count <= rule.target, difference: count > rule.target ? count - rule.target : rule.target - count };
}
export async function reserveMiniQuota(userId: string | null, capability: MiniCapability, requestKey: string) {
  if (!userId) return { ok: false as const, reason: "auth" as const };
  const store = chatStore(); if (!store) return { ok: false as const, reason: "unavailable" as const };
  const { data, error } = await store.rpc("reserve_mini_quota", { p_user_id: userId, p_capability: capability, p_request_key: requestKey });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row?.ok) return { ok: false as const, reason: row?.reason ?? "unavailable" as const };
  return { ok: true as const, reservationId: row.reservation_id as string, subscriptionId: row.subscription_id as string };
}
export async function finishMiniQuota(reservationId: string, commit: boolean) {
  const store = chatStore(); if (!store) return false;
  const { data } = await store.rpc("finish_mini_quota", { p_reservation_id: reservationId, p_commit: commit });
  return Boolean(data);
}
