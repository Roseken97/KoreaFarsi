import Anthropic from "@anthropic-ai/sdk";
import { chatConfig } from "./config";

let client: Anthropic | null = null;
/** One shared Anthropic client for the chat, the topic conversation and the voice coach. */
export const anthropic = () => (client ??= new Anthropic({ apiKey: chatConfig.anthropicApiKey }));
