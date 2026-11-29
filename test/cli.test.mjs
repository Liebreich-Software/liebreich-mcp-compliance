import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(__dirname, "../bin/liebreich.mjs");

test("CLI --help prints commands cleanly", () => {
  const out = execFileSync(process.execPath, [CLI, "--help"], { encoding: "utf-8" });
  assert.match(out, /liebreich enrich <domain>/);
  assert.match(out, /liebreich wallet/);
  assert.match(out, /liebreich mcp/);
});

test("CLI unknown command exits with status 2", () => {
  const res = spawnSync(process.execPath, [CLI, "nonexistent-cmd"], { encoding: "utf-8" });
  assert.equal(res.status, 2);
  assert.match(res.stderr, /Unknown command/);
});

test("CLI stdio MCP bridge proxies live initialize & tools/list (12 tools)", () => {
  const payload =
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "cli-test", version: "1.3.0" } },
    }) +
    "\n" +
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) +
    "\n";

  const res = spawnSync(process.execPath, [CLI, "mcp"], {
    input: payload,
    encoding: "utf-8",
    timeout: 15000,
  });
  assert.equal(res.status, 0, res.stderr);
  const lines = res.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].id, 1);
  assert.equal(lines[0].result.serverInfo.name, "liebreich-compliance-mcp");
  assert.equal(lines[1].id, 2);
  assert.equal(lines[1].result.tools.length, 12);
  assert.ok(lines[1].result.tools.some((t) => t.name === "enrich_b2b_company"));
});
