#!/usr/bin/env bash
set -euo pipefail

# 1. Zero-auth free tier (25 billable tool calls/day, 15 EU compliance tools)
claude mcp add --transport http liebreich https://liebreichsoftware.com/mcp

# 2. Optional paid tier (set LIEBREICH_API_KEY=lb_live_... first):
# claude mcp add --transport http liebreich-pro https://liebreichsoftware.com/mcp \
#   --header "X-API-Key: ${LIEBREICH_API_KEY}"
