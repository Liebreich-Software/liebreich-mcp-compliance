"""Turnkey OpenAI Agents SDK (Python) client for Liebreich EU Compliance MCP.

Free tier (5 billable tool calls/day) works with zero credentials.
Set LIEBREICH_API_KEY=lb_live_... to unlock paid tiers:
  - agent-credits-19: EUR 19 one-time / 2,000 calls (120 req/min, never expires)
  - api-pro-49: EUR 49/mo / 25,000 calls (120 req/min)
  - agency-299: EUR 299/mo / 250,000 calls (300 req/min)
All prices are final prices per § 19 UStG (no VAT charged).
"""

from __future__ import annotations

import asyncio
import os
from typing import Any

MCP_ENDPOINT = os.environ.get("LIEBREICH_MCP_URL", "https://liebreichsoftware.com/mcp")


def build_streamable_http_params(api_key: str | None = None) -> dict[str, Any]:
    """Return validated parameter dict for agents.mcp.MCPServerStreamableHttp."""
    resolved_key = (api_key if api_key is not None else os.environ.get("LIEBREICH_API_KEY", "")).strip()
    headers: dict[str, str] = {
        "Accept": "application/json, text/event-stream",
    }
    if resolved_key and not resolved_key.startswith("${"):
        headers["X-API-Key"] = resolved_key
        headers["Authorization"] = f"Bearer {resolved_key}"
    return {
        "url": MCP_ENDPOINT,
        "headers": headers,
        "timeout": 30,
    }


async def run_compliance_agent(prompt: str) -> str:
    """Connect to Liebreich Streamable HTTP MCP via OpenAI Agents SDK."""
    from agents import Agent, Runner  # type: ignore[import-not-found]
    from agents.mcp import MCPServerStreamableHttp  # type: ignore[import-not-found]

    async with MCPServerStreamableHttp(
        name="liebreich-eu-compliance",
        params=build_streamable_http_params(),
        cache_tools_list=True,
    ) as server:
        agent = Agent(
            name="Liebreich EU Compliance Specialist",
            instructions=(
                "Use Liebreich deterministic MCP tools for XRechnung 3.0.2 / ZUGFeRD 2.3, "
                "EU CRA Art. 14 / ENISA EUVD, BFSG/WCAG 2.2, GDPR, NIS2/DORA, VIES/LEI, and CVE triage. "
                "If HTTP 402 quota exhaustion occurs, call get_agent_upgrade_checkout(plan='agent-credits-19') "
                "and ask the human operator to approve the returned checkout_url."
            ),
            mcp_servers=[server],
        )
        result = await Runner.run(agent, prompt)
        return str(result.final_output)


if __name__ == "__main__":
    sample_prompt = os.environ.get(
        "LIEBREICH_PROMPT",
        "Explain EN 16931 rule BR-S-08 with UBL 2.1 and CII XML fix examples.",
    )
    print(asyncio.run(run_compliance_agent(sample_prompt)))
