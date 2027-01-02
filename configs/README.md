# Turnkey Client Configs — `liebreich-mcp-compliance` (`https://liebreichsoftware.com/mcp`)

All configs target the live publisher-operated Streamable HTTP endpoint (`https://liebreichsoftware.com/mcp`, canonical `https://liebreichsoftware.com/api/v1/mcp`) with zero Apify proxy dependency and zero hardcoded secrets.

| Client | Mode | File | Auth / Upgrade |
|---|---|---|---|
| **Claude Desktop** | `npx` stdio bridge | `claude-desktop.npx.json` | Empty `LIEBREICH_API_KEY` = 5 free billable calls/day; set `lb_live_...` for paid tier |
| **Claude Desktop** | `uvx` (`mcp-proxy`, works today) | `claude-desktop.uvx.json` | Empty `API_ACCESS_TOKEN` = free tier; set `lb_live_...` for paid tier |
| **Claude Desktop** | `uvx` native (`liebreich>=1.4.0`) | `claude-desktop.uvx-native.json` | Zero-dep stdlib bridge from `engine/liebreich_mcp_uvx_bridge.py` |
| **Claude Desktop** | Native Custom Connector UI | Settings -> Connectors -> `https://liebreichsoftware.com/mcp` | Zero-auth Streamable HTTP |
| **Cursor** | Direct Streamable HTTP + `npx`/`uvx` | `cursor.mcp.json` | Uses `url` + `${env:LIEBREICH_API_KEY}` |
| **Windsurf** | Direct Streamable HTTP + `npx`/`uvx` | `windsurf.mcp_config.json` | Uses Windsurf's native `serverUrl` + `${env:LIEBREICH_API_KEY}` |
| **n8n** | AI Agent `MCP Client Tool` (`httpStreamable`) | `n8n.mcp-client-workflow.json` | `authentication: "none"` (free) or `Header Auth` (`X-API-Key: lb_live_...`) |
| **OpenAI Agents SDK** | Python `MCPServerStreamableHttp` | `openai-agents.python.py` | `LIEBREICH_API_KEY` env var |
| **OpenAI Agents SDK** | TypeScript `MCPServerStreamableHttp` | `openai-agents.typescript.ts` | `LIEBREICH_API_KEY` env var |
| **OpenAI Responses API** | Hosted `"type": "mcp"` tool block | `openai-responses-api.json` | Read-only tools auto-approved; checkout tools `require_approval: always` |
| **Claude Code CLI** | Direct HTTP CLI | `claude-code.sh` | `claude mcp add --transport http liebreich https://liebreichsoftware.com/mcp` |

## Live Verified Pricing Tiers (`§ 19 UStG` final prices — no VAT charged)

- **Free Public Tier:** `25` billable `tools/call` / UTC day (`8 req/min` burst). Discovery (`initialize`, `tools/list`, `prompts/*`, `resources/*`) and checkout tools (`get_instant_compliance_checkout`, `get_agent_upgrade_checkout`, `start_agent_checkout`, `claim_agent_purchase`) are always free.
- **`agent-credits-19`:** `€19` one-time = `500` prepaid Pro calls (`€0.038/call`, `120 req/min`, never expires).
- **`api-pro-49`:** `€49/mo` = `25,000` calls/mo (`120 req/min`).
- **`agency-299`:** `€299/mo` = `250,000` calls/mo (`300 req/min`).
- **Per-call rails (HTTP 402):** Stripe MPP (`€0.05/call` via `WWW-Authenticate: Payment`) and x402 v2 (`$0.05 USDC` on Base `eip155:8453`, fail-safe until owner configures `LIEBREICH_X402_PAY_TO`).
