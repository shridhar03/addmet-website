import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "@/lib/mcp/server";

/** Public, read-only MCP endpoint (streamable HTTP, no sign-in, no sessions). */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handler = createMcpHandler(createServer, {
  responseMode: "json",
  maxRequestBodySize: 64 * 1024, // questions are tiny; anything bigger is refused
  maxSubscriptions: 1, // nothing here changes live, so don't hold connections open
  onerror: (e) => console.error("mcp request failed", e.message),
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name",
};

async function serve(req: Request) {
  const res = await handler.fetch(req);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(cors)) headers.set(k, v);
  headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, headers });
}

export { serve as GET, serve as POST, serve as DELETE };
export const OPTIONS = () => new Response(null, { status: 204, headers: cors });
