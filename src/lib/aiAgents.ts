/**
 * AI crawlers and assistants. They may read the public pages and nothing else:
 * robots.ts names them, and the enquiry API refuses them (isAiAgent).
 */
export const AI_AGENTS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User", "Claude-Agent",
  "Google-Extended", "Google-Agent", "Gemini-Deep-Research",
  "PerplexityBot", "Perplexity-User",
  "Applebot-Extended",
  "meta-externalagent", "meta-externalfetcher", "meta-webindexer",
  "Amazonbot", "Amzn-SearchBot", "Amzn-User",
  "MistralAI-User", "MistralAI-Index",
  "DuckAssistBot", "CCBot", "Bytespider",
] as const;

/** Paths no crawler or agent should open. The admin area is also locked by sign-in and 2FA. */
export const PRIVATE_PATHS = ["/admin", "/api/"];

export function isAiAgent(userAgent: string | null): boolean {
  const ua = (userAgent ?? "").toLowerCase();
  return AI_AGENTS.some((a) => ua.includes(a.toLowerCase()));
}
