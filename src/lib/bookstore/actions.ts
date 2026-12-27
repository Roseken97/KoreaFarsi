"use server";
import type { Format } from "./types";

export type PurchaseRequestInput = {
  name: string;
  contact: string;
  message: string;
  website: string; // honeypot — must stay empty
  lines: { slug: string; format: Format; quantity: number }[];
};

export type PurchaseRequestResult =
  | { ok: true }
  | { ok: false; error: "name" | "contact" | "empty" | "login" | "not_configured" | "generic" };

/** Legacy action is closed to customers; admin order and fulfilment tools are unchanged. */
export async function submitPurchaseRequest(input: PurchaseRequestInput): Promise<PurchaseRequestResult> {
  void input;
  return { ok: false, error: "generic" };
}
