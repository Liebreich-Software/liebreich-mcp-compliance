/**
 * Turnkey OpenAI Agents SDK (TypeScript) client for Liebreich EU Compliance MCP.
 *
 * Free tier (5 billable calls/day) requires no API key.
 * Set LIEBREICH_API_KEY=lb_live_... for paid plans:
 *   - agent-credits-19: EUR 19 one-time / 2,000 calls (120 req/min)
 *   - api-pro-49: EUR 49/mo / 25,000 calls (120 req/min)
 *   - agency-299: EUR 299/mo / 250,000 calls (300 req/min)
 * Final prices per § 19 UStG (no VAT charged).
 */

import { Agent, run, MCPServerStreamableHttp } from "@openai/agents";

export interface LiebreichMcpOptions {
  url?: string;
  apiKey?: string;
}

export function buildLiebreichMcpConfig(options: LiebreichMcpOptions = {}) {
  const url = options.url || process.env.LIEBREICH_MCP_URL || "https://liebreichsoftware.com/mcp";
  const apiKey = (options.apiKey ?? process.env.LIEBREICH_API_KEY ?? "").trim();
  const headers: Record<string, string> = {
    Accept: "application/json, text/event-stream",
  };
  if (apiKey && !apiKey.startsWith("${")) {
    headers["X-API-Key"] = apiKey;
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  return {
    name: "liebreich-eu-compliance",
    url,
    requestInit: { headers },
    cacheToolsList: true,
  };
}

export async function runComplianceAgent(prompt: string): Promise<string> {
  const mcpServer = new MCPServerStreamableHttp(buildLiebreichMcpConfig());
  await mcpServer.connect();
  try {
    const agent = new Agent({
      name: "Liebreich EU Compliance Specialist",
      instructions:
        "Use Liebreich deterministic MCP tools for XRechnung 3.0.2 / ZUGFeRD 2.3, EU CRA Art. 14 / ENISA EUVD, " +
        "BFSG/WCAG 2.2, GDPR, NIS2/DORA KYB, VIES/LEI, and CVE triage. On HTTP 402 quota exhaustion, " +
        "call get_agent_upgrade_checkout({ plan: 'agent-credits-19' }) and present the checkout_url for human approval.",
      mcpServers: [mcpServer],
    });
    const result = await run(agent, prompt);
    return String(result.finalOutput ?? "");
  } finally {
    await mcpServer.close();
  }
}
