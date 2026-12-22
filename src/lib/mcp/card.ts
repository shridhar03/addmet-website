import { siteUrl } from "../env.ts";

/**
 * Who the MCP server is and where it lives. The server itself (server.ts) and the
 * published cards both read these values, so they can't contradict each other.
 */
export const mcpServer = {
  name: "com.addmetsurfacetechnology/website",
  title: "ADD MET Surface Technology",
  version: "1.0.0",
  description: "Read-only facts about ADD MET's metal surface treatments and how to contact the company.",
  websiteUrl: `${siteUrl}/`,
};

export const mcpUrl = `${siteUrl}/mcp`;
export const mcpCapabilities = { tools: { listChanged: false } };
/** Newest first. Both generations are answered by the same endpoint. */
export const protocolVersions = ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26"];

/** MCP Server Card in its final form (SEP-2127, which replaced SEP-1649). */
export const serverCard = () => ({
  $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  ...mcpServer,
  remotes: [{ type: "streamable-http", url: mcpUrl, supportedProtocolVersions: protocolVersions }],
});

/**
 * The card at /.well-known/mcp/server-card.json. Tools written for the SEP-1649 draft
 * look there and expect these extra fields; the final schema allows them.
 */
export const wellKnownServerCard = () => ({
  ...serverCard(),
  protocolVersion: protocolVersions[0],
  serverInfo: { name: mcpServer.name, title: mcpServer.title, version: mcpServer.version },
  transport: { type: "streamable-http", endpoint: mcpUrl },
  capabilities: mcpCapabilities,
  authentication: { required: false },
});

/** AI Catalog: the standard place to look up which MCP servers a domain offers. */
export const aiCatalog = () => ({
  specVersion: "1.0",
  entries: [{
    identifier: `urn:air:${new URL(siteUrl).hostname.replace(/^www\./, "")}:mcp:website`,
    type: "application/mcp-server-card+json",
    url: `${mcpUrl}/server-card`,
  }],
});
