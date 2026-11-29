#!/usr/bin/env node
/**
 * Liebreich Software — Zero-Dependency CLI & Stdio MCP Bridge (v1.3.0)
 *
 * Works out of the box on Node.js 18+ with zero external npm dependencies:
 *   npx -y github:Liebreich-Software/liebreich-mcp-compliance enrich stripe.com
 *   npx -y github:Liebreich-Software/liebreich-mcp-compliance audit https://example.com
 *   npx -y github:Liebreich-Software/liebreich-mcp-compliance nis2 deutsche-boerse.com
 *   npx -y github:Liebreich-Software/liebreich-mcp-compliance erechnung ./invoice.xml
 *   npx -y github:Liebreich-Software/liebreich-mcp-compliance wallet
 *   npx -y github:Liebreich-Software/liebreich-mcp-compliance mcp   (stdio JSON-RPC bridge)
 */

import fs from "node:fs";
import readline from "node:readline";

const BASE_URL = (process.env.LIEBREICH_BASE_URL || "https://liebreichsoftware.com").replace(/\/+$/, "");
const API_KEY = (process.env.LIEBREICH_API_KEY || "").trim();

function buildHeaders(contentType = "application/json") {
  const headers = {
    "Content-Type": contentType,
    "Accept": "application/json",
    "User-Agent": "liebreich-cli/1.3.0 (+https://liebreichsoftware.com/agents/)",
  };
  if (API_KEY) {
    headers["Authorization"] = `Bearer ${API_KEY}`;
  }
  return headers;
}

async function postJson(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: buildHeaders("application/json"),
    body: JSON.stringify(body),
  });
  const remaining = res.headers.get("x-liebreich-credits-remaining");
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data, remaining };
}

async function runStdioMcpBridge() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const res = await fetch(`${BASE_URL}/mcp`, {
        method: "POST",
        headers: buildHeaders("application/json"),
        body: trimmed,
      });
      if (res.status === 202 || res.status === 204) {
        continue;
      }
      const out = (await res.text()).trim();
      if (out) {
        process.stdout.write(out + "\n");
      }
    } catch (err) {
      let id = null;
      try {
        id = JSON.parse(trimmed)?.id ?? null;
      } catch {
        id = null;
      }
      if (id !== null) {
        process.stdout.write(
          JSON.stringify({
            jsonrpc: "2.0",
            id,
            error: { code: -32000, message: `Upstream MCP transport error: ${err.message}` },
          }) + "\n"
        );
      } else {
        process.stderr.write(`[liebreich-mcp] transport error: ${err.message}\n`);
      }
    }
  }
}

function printHelp() {
  console.log(`Liebreich Software CLI & MCP Bridge (v1.3.0)
Deterministic Global B2B Enrichment & EU Compliance Engines

Usage:
  liebreich enrich <domain>              Global company profile, 75+ tech stack, LEI/VAT, contacts & ATS hiring velocity
  liebreich audit <url>                  4-pillar 360° website check (GDPR/TDDDG + WCAG 2.2/BFSG + Imprint + Cyber)
  liebreich bfsg <url>                   26-rule WCAG 2.2 AA / EAA / § 14 BFSG accessibility audit
  liebreich gdpr <url>                   EU GDPR / § 25 TDDDG pre-consent cookies, remote Google Fonts & tracker audit
  liebreich nis2 <domain>                4-layer NIS2 (§ 30 BSIG) & EU DORA supplier KYB dossier
  liebreich domain <domain>              SPF (10-lookup), DMARC, CAA, TLS, HTTP headers & RDAP grader
  liebreich vat <vat-or-lei>             Official EU Commission VIES VAT & GLEIF v1 ISO-17442 LEI verification
  liebreich cve <CVE-ID>                 CISA KEV + FIRST EPSS + NIST NVD deterministic SLA patch triage
  liebreich erechnung <file.xml|pdf>     XRechnung 3.0 (UBL/CII) & ZUGFeRD EN 16931 validation in RAM
  liebreich wallet [product_id]          Start 1-tap Stripe checkout (default: agent-credits-19 = €19 / 500 Pro calls)
  liebreich claim <session> <token>      Claim live lb_live_... API key after 1-tap Stripe payment
  liebreich mcp                          Run stdio JSON-RPC 2.0 MCP bridge to ${BASE_URL}/mcp

Flags:
  --json                                 Output full raw JSON payload
  -h, --help                             Show this help message

Environment:
  LIEBREICH_API_KEY=lb_live_...          Optional Bearer key (120 req/min + 100% unlocked fixes & contacts)
`);
}

function printSummary(cmd, data, remaining) {
  if (cmd === "enrich") {
    const p = data.companyProfile || {};
    const inf = data.infrastructureAndSecurity || {};
    const h = data.hiring || {};
    const c = data.contacts || {};
    console.log(`\n=== B2B Company Enrichment: ${p.name || data.domain} (${data.apexDomain || data.domain}) ===`);
    console.log(`  Legal / Registry : ${[p.legalForm, p.jurisdiction || p.country, p.lei ? `LEI ${p.lei}` : null, p.vatId ? `VAT ${p.vatId}` : null].filter(Boolean).join(" | ") || "—"}`);
    console.log(`  Mail & Cyber     : ${inf.mailProvider || "—"} | DMARC=${inf.dmarcPolicy || "—"} | Security=${inf.securityScore ?? "—"}/100 (${inf.securityGrade || "—"})`);
    console.log(`  Tech Signals     : ${data.techStackCount ?? (data.techStack || []).length} detected (${(data.techStack || []).slice(0, 6).map((t) => t.name).join(", ") || "—"})`);
    console.log(`  Live ATS Hiring  : ${h.hiringVelocityBand || "QUIET"} | ${h.totalOpenRoles ?? 0} open roles${h.atsPlatform ? ` on ${h.atsPlatform}` : ""}`);
    if ((h.buyerIntentSignals || []).length) {
      console.log(`  Buyer Intent     : ${h.buyerIntentSignals.join(", ")}`);
    }
    if ((c.emails || []).length) {
      console.log(`  Emails           : ${c.emails.join(", ")}`);
    }
    if (data.previewMode && data.gatedItemsCount > 0) {
      console.log(`\n  [Free Preview] ${data.gatedItemsCount} additional contacts/roles/tech signals masked.`);
      console.log(`  Unlock 500 Pro Enrichments (€19 one-time, never expires): run 'liebreich wallet' or visit https://liebreichsoftware.com/pricing/?plan=agent-credits-19`);
    }
  } else if (cmd === "audit") {
    const pil = data.pillars || {};
    console.log(`\n=== 360° EU Website Legal & Security Audit: ${data.url || data.domain} ===`);
    console.log(`  Overall Score : ${data.overallScore}/100 (${data.overallGrade}) | Total Findings: ${data.totalFindingCount}`);
    console.log(`  GDPR / TDDDG  : ${pil.dsgvo?.score ?? "—"}/100 (${pil.dsgvo?.grade || "—"}) | Fonts: ${pil.dsgvo?.externalFontCount ?? 0} | Trackers: ${pil.dsgvo?.eagerTrackerCount ?? 0}`);
    console.log(`  WCAG / BFSG   : ${pil.bfsg?.score ?? "—"}/100 (${pil.bfsg?.grade || "—"}) | Findings: ${pil.bfsg?.findingCount ?? 0} | § 14 Statement: ${pil.bfsg?.hasStatement}`);
    console.log(`  Imprint       : ${pil.impressum?.score ?? "—"}/100 | ${pil.impressum?.companyName || "—"}`);
    console.log(`  Cyber Hygiene : ${pil.cyber?.score ?? "—"}/100 (${pil.cyber?.grade || "—"}) | DMARC=${pil.cyber?.dmarcPolicy || "—"} | TLS=${pil.cyber?.tlsVersion || "—"}`);
    if (data.quickFixCheckoutUrl) {
      console.log(`\n  Unlock all copy-paste HTML/server fixes (€39 one-time, ~15s): ${data.quickFixCheckoutUrl}`);
    }
  } else if (cmd === "wallet") {
    console.log(`\n=== Liebreich Headless Agent Checkout (${data.productId}) ===`);
    console.log(`  Product      : ${data.productName} (€${data.amountEur})`);
    console.log(`  Approval URL : ${data.approvalUrl}`);
    console.log(`  Session ID   : ${data.sessionId}`);
    console.log(`  Claim Token  : ${data.claimToken}`);
    console.log(`\n  After 1-tap Stripe approval, claim your live API key with:`);
    console.log(`    liebreich claim ${data.sessionId} ${data.claimToken}`);
  } else if (cmd === "claim") {
    console.log(`\n=== Liebreich Purchase Claim ===`);
    if (data.apiKey) {
      console.log(`  Status  : ACTIVE`);
      console.log(`  API Key : ${data.apiKey}`);
      console.log(`\n  Run: export LIEBREICH_API_KEY="${data.apiKey}"`);
    } else {
      console.log(JSON.stringify(data, null, 2));
    }
  } else {
    console.log(JSON.stringify(data, null, 2));
  }
  if (remaining !== null) {
    console.log(`  [Wallet Credits Remaining: ${remaining}]`);
  }
}

async function main() {
  const rawArgs = process.argv.slice(2);
  const asJson = rawArgs.includes("--json");
  const args = rawArgs.filter((a) => a !== "--json");
  const cmd = (args[0] || "").toLowerCase();

  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
    printHelp();
    process.exit(0);
  }

  if (cmd === "mcp") {
    await runStdioMcpBridge();
    return;
  }

  if (cmd === "wallet") {
    const productId = args[1] || "agent-credits-19";
    const target = args[2] || "";
    const r = await postJson("/api/v1/agent/checkout", { product_id: productId, target });
    if (!r.ok) {
      console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
      process.exit(1);
    }
    if (asJson) console.log(JSON.stringify(r.data, null, 2));
    else printSummary("wallet", r.data, r.remaining);
    return;
  }

  if (cmd === "claim") {
    const [, sid, tok] = args;
    if (!sid || !tok) {
      console.error("Usage: liebreich claim <session_id> <claim_token>");
      process.exit(2);
    }
    const r = await postJson("/api/v1/agent/claim", { session_id: sid, claim_token: tok });
    if (!r.ok) {
      console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
      process.exit(1);
    }
    if (asJson) console.log(JSON.stringify(r.data, null, 2));
    else printSummary("claim", r.data, r.remaining);
    return;
  }

  if (cmd === "erechnung") {
    const filePath = args[1];
    if (!filePath || !fs.existsSync(filePath)) {
      console.error("Usage: liebreich erechnung <path-to-xrechnung.xml|zugferd.pdf>");
      process.exit(2);
    }
    const buf = fs.readFileSync(filePath);
    const isPdf = filePath.toLowerCase().endsWith(".pdf");
    const res = await fetch(`${BASE_URL}/api/v1/erechnung-check`, {
      method: "POST",
      headers: buildHeaders(isPdf ? "application/pdf" : "application/xml"),
      body: buf,
    });
    const data = await res.json();
    if (!res.ok) {
      console.error(`Error HTTP ${res.status}:`, JSON.stringify(data, null, 2));
      process.exit(1);
    }
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  const endpointMap = {
    enrich: "/api/v1/company-enrich",
    audit: "/api/v1/website-360-check",
    bfsg: "/api/v1/bfsg-check",
    gdpr: "/api/v1/dsgvo-check",
    nis2: "/api/v1/nis2-supplier-check",
    domain: "/api/v1/domain-audit",
    vat: "/api/v1/vat-lei-check",
    cve: "/api/v1/cve-triage",
  };

  const endpoint = endpointMap[cmd];
  if (!endpoint) {
    console.error(`Unknown command '${cmd}'. Run 'liebreich --help' for usage.`);
    process.exit(2);
  }
  const target = args[1];
  if (!target) {
    console.error(`Missing target argument for '${cmd}'. Run 'liebreich --help' for usage.`);
    process.exit(2);
  }

  const r = await postJson(endpoint, { domain: target });
  if (!r.ok) {
    console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
    process.exit(1);
  }
  if (asJson) {
    console.log(JSON.stringify(r.data, null, 2));
  } else {
    printSummary(cmd, r.data, r.remaining);
  }
}

main().catch((err) => {
  console.error(err?.message || String(err));
  process.exit(1);
});
