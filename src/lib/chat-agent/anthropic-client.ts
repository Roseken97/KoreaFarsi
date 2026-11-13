import Anthropic from "@anthropic-ai/sdk";
import { chatConfig } from "./config";

let client: Anthropic | null = null;
/**
 * One shared Anthropic client for the chat, the topic conversation and the voice coach.
 * With a third-party, Anthropic-compatible provider (ANTHROPIC_BASE_URL set) the key is also sent as
 * "Authorization: Bearer …", since some providers read it from there instead of x-api-key.
 */
export const anthropic = () =>
  (client ??= new Anthropic({
    apiKey: chatConfig.anthropicApiKey,
    ...(process.env.ANTHROPIC_BASE_URL ? { authToken: chatConfig.anthropicApiKey } : {}),
  }));
