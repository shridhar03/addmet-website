import { aiCatalog } from "@/lib/mcp/card";
import { publicJson } from "@/lib/mcp/http";

export const dynamic = "force-dynamic";

export const GET = (req: Request) => publicJson(req, aiCatalog(), "application/ai-catalog+json");
