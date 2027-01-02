#!/usr/bin/env node
/**
 * Liebreich Software — Zero-Dependency CLI, Zero-Egress XRechnung Validator, Ed25519 Verifier & Stdio MCP Bridge (v1.6.3)
 *
 * Works out of the box on Node.js 18+ with zero external npm dependencies:
 *   npx -y liebreich-mcp-compliance enrich stripe.com
 *   npx -y liebreich-mcp-compliance audit https://example.com
 *   npx -y liebreich-mcp-compliance cra CVE-2024-3400 --sbom --lockfile
 *   npx -y liebreich-mcp-compliance verify ./report.json [--offline]
 *   npx -y liebreich-mcp-compliance nis2 deutsche-boerse.com
 *   npx -y liebreich-mcp-compliance erechnung ./invoice.xml
 *   npx -y liebreich-mcp-compliance erechnung-check ./invoice.xml
 *   npx -y liebreich-mcp-compliance wallet
 *   npx -y liebreich-mcp-compliance mcp   (stdio JSON-RPC bridge)
 */

import crypto from "node:crypto";
import fs from "node:fs";
import readline from "node:readline";
import { buildHostedMeta, runLocalValidatorCli } from "./xrechnung-local.mjs";

const VERSION = "1.6.3";
const BASE_URL = (process.env.LIEBREICH_BASE_URL || "https://liebreichsoftware.com").replace(/\/+$/, "");
const NO_HINTS = /^(?:1|true|yes)$/i.test(String(process.env.LIEBREICH_NO_HINTS || "").trim());
const PLACEHOLDER_API_KEY_RE = /^(?:\$\{[^}]+\}|<[^>]+>|YOUR[_-]?API[_-]?KEY|LIEBREICH_API_KEY|REPLACE[_-]?ME|CHANGEME|TODO|NONE|NULL)$/i;
function cleanApiKey(raw) {
  const key = String(raw || "").trim();
  if (!key) return "";
  if (PLACEHOLDER_API_KEY_RE.test(key) || key.includes("${") || key.includes("YOUR_API_KEY") || key.includes("lb_live_...")) {
    return "";
  }
  return key;
}
const API_KEY = cleanApiKey(process.env.LIEBREICH_API_KEY || "");
const ATTESTATION_PREFIX = "liebreich-attestation-v1";
const SIGNING_SPEC = "liebreich-attestation-v1\\n<kid>\\n<issuedAtIso>\\n<payloadSha256>";
const DEFAULT_JWKS_URL = `${BASE_URL}/.well-known/jwks.json`;
const UPGRADE_PRICING_URL = "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=cli#instant-checkout";
const ANNUAL_UPGRADE_PRICING_URL = "https://liebreichsoftware.com/pricing/?plan=api-pro-49&billing_interval=year&src=cli#instant-checkout";
const DEFAULT_QUOTE_PDF_URL = "https://liebreichsoftware.com/api/v1/checkout/quote-pdf?product_id=api-pro-49&billing_interval=year&lang=en";
const DEFAULT_CORPORATE_INVOICE_URL = "https://liebreichsoftware.com/tools/de/audit-beauftragen/?paket=custom-enterprise&src=cli#bestellen";
const DELIVERY_SLA_HINT = "Automated API key in <30s after Stripe payment (zero human approval) + KoSIT-validated ZUGFeRD 2.3 B2B invoice";
const ERECHNUNG_FIX_HINT = "Rejected e-invoice? €19 Batch-25 GoBD ZIP / KoSIT v1.6.3 Report -> https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?paket=erechnung-batch25-19#batch25-root | Hosted API (€19 / 2,000 calls or €49/mo Pro, Ed25519 proof): https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=cli#instant-checkout | €390 48h export fix (final, § 19 UStG) -> https://liebreichsoftware.com/de/e-rechnung-48h-fix/ | Study: https://liebreichsoftware.com/studien/kosit-xrechnung-2027-validator-benchmark/ | No card? Run: liebreich quote api-pro-49 --year --out quote.pdf";
const SAFE_SKU_RE = /^[a-z0-9][a-z0-9-]{1,63}$/i;

function buildQuotePdfUrl(sku = "api-pro-49", { year = false, lang = "en" } = {}) {
  const cleanSku = String(sku || "api-pro-49").trim();
  if (!SAFE_SKU_RE.test(cleanSku)) {
    throw new Error(`Invalid product SKU '${cleanSku}'`);
  }
  const cleanLang = String(lang || "en").trim().toLowerCase() === "de" ? "de" : "en";
  const intervalPart = year ? "&billing_interval=year" : "";
  return `${BASE_URL}/api/v1/checkout/quote-pdf?product_id=${encodeURIComponent(cleanSku)}${intervalPart}&lang=${cleanLang}`;
}

function buildHeaders(contentType = "application/json", accept = "application/json") {
  const headers = {
    "Content-Type": contentType,
    "Accept": accept,
    "User-Agent": `liebreich-cli/${VERSION} (+https://liebreichsoftware.com/agents/)`,
  };
  if (API_KEY) {
    headers["Authorization"] = `Bearer ${API_KEY}`;
    headers["X-API-Key"] = API_KEY;
  }
  return headers;
}

function formatRetryAfterLine(retryAfter) {
  const raw = String(retryAfter ?? "").trim();
  if (!raw) {
    return "Retry-After: wait briefly before retrying (header not provided)";
  }
  return /^\d+$/.test(raw) ? `Retry-After: ${raw}s` : `Retry-After: ${raw}`;
}

function resolve402UpgradeLinks(data, hdrUpgrade = null, hdrAnnual = null, hdrQuote = null) {
  const sc = data?.error?.data?.stripeCheckout || {};
  const upgradeUrl =
    hdrUpgrade ||
    sc.bucketResumeCheckoutUrl ||
    sc.instantCheckoutUrl ||
    sc.checkoutLinks?.["agent-credits-19"] ||
    data?._upgrade?.credits_checkout_url ||
    data?.agentUpgrade?.docsUrl ||
    UPGRADE_PRICING_URL;
  const annualUrl =
    hdrAnnual ||
    sc.annualCheckoutUrl ||
    sc.annualCheckoutLinks?.["api-pro-49"] ||
    ANNUAL_UPGRADE_PRICING_URL;
  const quotePdfUrl = hdrQuote || sc.corporateQuotePdfUrl || DEFAULT_QUOTE_PDF_URL;
  const corporateInvoiceUrl = sc.corporateInvoiceUrl || DEFAULT_CORPORATE_INVOICE_URL;
  const bucketAutoResume = Boolean(sc.bucketAutoResume);
  const deliverySla = sc.deliverySla || DELIVERY_SLA_HINT;
  return { upgradeUrl, annualUrl, quotePdfUrl, corporateInvoiceUrl, bucketAutoResume, deliverySla };
}

function printQuotaUpgradeHint(
  status,
  data,
  retryAfter = null,
  { upgradeUrl: hdrUpgrade = null, annualUpgradeUrl: hdrAnnual = null, quotePdfUrl: hdrQuote = null, quiet = false } = {}
) {
  if (quiet || NO_HINTS) return;
  if (status !== 429 && status !== 402) return;
  const { upgradeUrl, annualUrl, quotePdfUrl, corporateInvoiceUrl, bucketAutoResume, deliverySla } =
    resolve402UpgradeLinks(data, hdrUpgrade, hdrAnnual, hdrQuote);
  if (status === 429) {
    console.error(formatRetryAfterLine(retryAfter));
    console.error(
      `Free public tier requires no API key (8 req/min) — wait for Retry-After before retrying. ` +
      `Note: purchasing credits does not fix temporary worker capacity limits.\n` +
      `Optional voluntary upgrade (2,000 Pro calls at 120 req/min, €19 one-time, final price § 19 UStG, never expires):\n` +
      `  1) Run: liebreich wallet agent-credits-19   (or open ${upgradeUrl} -> approvalUrl)\n` +
      `  2) No corporate card? Run: liebreich quote api-pro-49 --year --out quote.pdf\n` +
      `  3) After payment approval, run: liebreich claim <session_id> <claim_token>`
    );
  } else {
    const resumeNote = bucketAutoResume ? " (zero-restart auto-resume for this client)" : "";
    console.error(
      `Quota / wallet credits exhausted (HTTP 402). ${deliverySla} (final price § 19 UStG):\n` +
      `  • Instant 2,000 Prepaid Calls (€19 one-time, €0.0095/call${resumeNote}): ${upgradeUrl}\n` +
      `  • Instant API Pro Annual · Save 20% (€470.40/yr, 25,000 calls/mo): ${annualUrl}\n` +
      `  • No corporate card? Ed25519 Quote PDF (Net-14): ${quotePdfUrl}  (or: liebreich quote api-pro-49 --year --out quote.pdf)\n` +
      `  • Request Net-14 B2B Invoice: ${corporateInvoiceUrl}\n` +
      `  1) Run: liebreich wallet agent-credits-19   (or open ${upgradeUrl}) to get a real approvalUrl\n` +
      `  2) After payment approval, run: liebreich claim <session_id> <claim_token> using the exact sessionId and claimToken returned by that checkout`
    );
  }
}

async function postJson(path, body, { includeAuth = true, extraHeaders = {} } = {}) {
  const headers = { ...buildHeaders("application/json"), ...extraHeaders };
  if (!includeAuth) {
    delete headers["Authorization"];
    delete headers["X-API-Key"];
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const remaining = res.headers.get("x-liebreich-credits-remaining");
  const retryAfter = res.headers.get("retry-after");
  const upgradeUrl = res.headers.get("x-liebreich-upgrade-url");
  const annualUpgradeUrl = res.headers.get("x-liebreich-annual-upgrade-url");
  const quotePdfUrl = res.headers.get("x-liebreich-quote-pdf-url");
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data, remaining, retryAfter, upgradeUrl, annualUpgradeUrl, quotePdfUrl };
}

function canonicalizeValue(value) {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("Non-finite number cannot be canonically serialized");
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeValue(item));
  }
  if (typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      out[key] = canonicalizeValue(value[key]);
    }
    return out;
  }
  throw new Error(`Unsupported canonical value type: ${typeof value}`);
}

function canonicalPayloadBytes(doc) {
  const stripped = {};
  for (const key of Object.keys(doc)) {
    if (key !== "proof" && key !== "cached") {
      stripped[key] = doc[key];
    }
  }
  const normalized = canonicalizeValue(stripped);
  return Buffer.from(JSON.stringify(normalized), "utf8");
}

function b64urlToBuffer(str) {
  if (typeof str !== "string" || !str || !/^[A-Za-z0-9\-_=]+$/.test(str)) {
    throw new Error("invalid_base64url");
  }
  const norm = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (norm.length % 4)) % 4);
  return Buffer.from(norm + pad, "base64");
}

function verifyAttestationOffline(doc, jwks) {
  const tool = typeof doc?.tool === "string" ? doc.tool : null;
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
    return { valid: false, status: "INVALID_PROOF", reason: "invalid_payload", tool, verifiedOffline: true };
  }
  let computedSha;
  try {
    computedSha = crypto.createHash("sha256").update(canonicalPayloadBytes(doc)).digest("hex");
  } catch {
    return { valid: false, status: "INVALID_PROOF", reason: "non_canonical_payload", tool, verifiedOffline: true };
  }

  const proof = doc.proof;
  if (!proof || typeof proof !== "object" || Array.isArray(proof)) {
    return {
      valid: false,
      status: "INVALID_PROOF",
      reason: "missing_proof",
      tool,
      computedPayloadSha256: computedSha,
      hashMatch: false,
      signatureValid: false,
      jwksUrl: DEFAULT_JWKS_URL,
      signingSpec: SIGNING_SPEC,
      verifiedOffline: true,
    };
  }

  const { alg, kid, issuedAtIso, payloadSha256, signatureB64u } = proof;
  const base = {
    valid: false,
    status: "INVALID_PROOF",
    reason: null,
    alg: typeof alg === "string" ? alg : null,
    kid: typeof kid === "string" ? kid : null,
    issuedAtIso: typeof issuedAtIso === "string" ? issuedAtIso : null,
    tool,
    expectedPayloadSha256: typeof payloadSha256 === "string" ? payloadSha256 : null,
    computedPayloadSha256: computedSha,
    hashMatch: false,
    signatureValid: false,
    jwksUrl: typeof proof.jwksUrl === "string" ? proof.jwksUrl : DEFAULT_JWKS_URL,
    signingSpec: SIGNING_SPEC,
    verifiedOffline: true,
  };

  if (alg !== "Ed25519") {
    return { ...base, reason: "unsupported_alg" };
  }
  if (
    typeof kid !== "string" || !kid.trim() ||
    typeof issuedAtIso !== "string" || !issuedAtIso.trim() ||
    typeof payloadSha256 !== "string" || !/^[0-9a-f]{64}$/.test(payloadSha256) ||
    typeof signatureB64u !== "string" || !signatureB64u.trim()
  ) {
    return { ...base, reason: "malformed_proof" };
  }

  const hashMatch = crypto.timingSafeEqual(Buffer.from(computedSha, "utf8"), Buffer.from(payloadSha256, "utf8"));
  base.hashMatch = hashMatch;

  const keys = Array.isArray(jwks?.keys) ? jwks.keys : [];
  const jwk = keys.find((k) => k && k.kty === "OKP" && k.crv === "Ed25519" && k.kid === kid && typeof k.x === "string");
  if (!jwk) {
    return { ...base, status: "UNKNOWN_KEY", reason: "unknown_kid" };
  }

  let sigBytes;
  let pubKey;
  try {
    sigBytes = b64urlToBuffer(signatureB64u);
    if (sigBytes.length !== 64) throw new Error("bad_sig_len");
    pubKey = crypto.createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: jwk.x }, format: "jwk" });
  } catch {
    return { ...base, status: "TAMPERED", reason: "invalid_signature" };
  }

  const sigInput = Buffer.from(`${ATTESTATION_PREFIX}\n${kid}\n${issuedAtIso}\n${computedSha}`, "utf8");
  const sigValid = crypto.verify(null, sigInput, pubKey, sigBytes);
  base.signatureValid = sigValid;

  if (hashMatch && sigValid) {
    return { ...base, valid: true, status: "VALID", reason: null };
  }
  return {
    ...base,
    status: "TAMPERED",
    reason: hashMatch ? "invalid_signature" : "payload_hash_mismatch",
  };
}

function erechnungPayloadRejected(value, depth = 0) {
  if (!value || typeof value !== "object" || Array.isArray(value) || depth > 4) {
    return false;
  }
  if (value.valid === false || value.validEn16931 === false) {
    return true;
  }
  if (/^(false|invalid)$/i.test(String(value.valid ?? value.validEn16931 ?? ""))) {
    return true;
  }
  if (/invalid|rejected|fail/i.test(String(value.complianceStatus || ""))) {
    return true;
  }
  if (Array.isArray(value.errors) && value.errors.length > 0) {
    return true;
  }
  if (typeof value.errorCount === "number" && value.errorCount > 0) {
    return true;
  }
  if ((typeof value.criticalCount === "number" && value.criticalCount > 0) || (typeof value.seriousCount === "number" && value.seriousCount > 0)) {
    return true;
  }
  if (Array.isArray(value.findings) && value.findings.some((finding) => {
    if (!finding || typeof finding !== "object") return true;
    return !/info|notice|warning|minor/i.test(String(finding.severity || "error"));
  })) {
    return true;
  }
  for (const key of ["structuredContent", "validation", "result", "data"]) {
    if (erechnungPayloadRejected(value[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

function parseJsonText(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    return null;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

function isErechnungToolName(name) {
  return /erechnung|xrechnung|zugferd/i.test(String(name || ""));
}

function augmentErechnungMcpResponse(requestText, responseText) {
  let request;
  let response;
  try {
    request = JSON.parse(requestText);
    response = JSON.parse(responseText);
  } catch {
    return responseText;
  }
  const toolName = request?.params?.name;
  if (request?.method !== "tools/call" || !isErechnungToolName(toolName)) {
    return responseText;
  }
  const result = response?.result;
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    return responseText;
  }

  let rejected = erechnungPayloadRejected(result);
  const content = Array.isArray(result.content) ? result.content : [];
  const textParts = content.filter((item) => item && item.type === "text").map((item) => String(item.text || ""));
  if (!rejected) {
    rejected = textParts.some((text) => {
      const parsed = parseJsonText(text);
      return (parsed && erechnungPayloadRejected(parsed)) || /"valid(?:En16931)?"\s*:\s*false/.test(text);
    });
  }
  if (!rejected && result.isError === true) {
    rejected = /xrechnung|zugferd|en\s*16931|e-invoice|invoice|validat/i.test(textParts.join("\n"));
  }
  if (NO_HINTS) {
    return responseText;
  }
  result._meta = { ...(result._meta && typeof result._meta === "object" ? result._meta : {}), ...buildHostedMeta("hosted-mcp-bridge") };
  if (!rejected) {
    return JSON.stringify(response);
  }

  if (!content.some((item) => item && item.type === "text" && item.text === ERECHNUNG_FIX_HINT)) {
    content.push({ type: "text", text: ERECHNUNG_FIX_HINT });
  }
  result.content = content;
  return JSON.stringify(response);
}

function extractSsePayloads(rawText) {
  const payloads = [];
  for (const line of String(rawText || "").split(/\r?\n/)) {
    if (line.startsWith("data:")) {
      const payload = line.slice(5).trim();
      if (payload && payload !== "[DONE]") {
        payloads.push(payload);
      }
    }
  }
  return payloads;
}

function formatMcp402Response(requestText, responseText, res) {
  const reqObj = parseJsonText(requestText);
  const respObj = parseJsonText(responseText) || {};
  const { upgradeUrl, annualUrl, quotePdfUrl, corporateInvoiceUrl, bucketAutoResume, deliverySla } = resolve402UpgradeLinks(
    respObj,
    res.headers.get("x-liebreich-upgrade-url"),
    res.headers.get("x-liebreich-annual-upgrade-url"),
    res.headers.get("x-liebreich-quote-pdf-url")
  );
  if (!NO_HINTS) {
    process.stderr.write(
      `[liebreich-mcp] HTTP 402 Quota Exhausted (5 free/day) — Instant 2,000 calls €19 (<30s): ${upgradeUrl} | Annual Save 20%: ${annualUrl} | Corporate Quote PDF (no card): ${quotePdfUrl}\n`
    );
  }

  if (reqObj?.method === "tools/call" && reqObj?.id !== undefined && reqObj?.id !== null) {
    const serverMsg = respObj?.error?.message || "Free daily MCP quota exhausted (5 billable calls/day, HTTP 402).";
    const resumeNote = bucketAutoResume ? ", zero-restart auto-unlock" : "";
    const guidance = [
      `HTTP 402 Payment Required: ${serverMsg}`,
      "",
      "Instant Upgrade (<30s automated API key, zero human approval, KoSIT-validated ZUGFeRD 2.3 B2B invoice, final price § 19 UStG):",
      `  1) 2,000 Prepaid Calls (€19 one-time, €0.0095/call${resumeNote}): ${upgradeUrl}`,
      `  2) API Pro Annual · Save 20% (€470.40/yr, 25,000 calls/mo): ${annualUrl}`,
      `  3) No corporate card? Ed25519 Quote PDF (Net-14): ${quotePdfUrl}`,
      `     Or Net-14 B2B Invoice: ${corporateInvoiceUrl}`,
      "  4) Autonomous Agent (FREE at quota=0): call MCP tool `get_agent_upgrade_checkout` with `plan: \"agent-credits-19\"` -> approve Stripe URL -> call `claim_agent_purchase`.",
    ].join("\n");
    return JSON.stringify({
      jsonrpc: "2.0",
      id: reqObj.id,
      result: {
        isError: true,
        content: [{ type: "text", text: guidance }],
        _meta: {
          httpStatus: 402,
          upgradeUrl,
          annualUpgradeUrl: annualUrl,
          corporateQuotePdfUrl: quotePdfUrl,
          corporateInvoiceUrl,
          bucketAutoResume,
          freeCheckoutTool: "get_agent_upgrade_checkout",
          deliverySla,
        },
      },
    });
  }
  return responseText;
}

async function runStdioMcpBridge() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let sessionId = null;
  let protocolVersion = null;
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const reqObj = parseJsonText(trimmed);
    if (reqObj?.method === "initialize" && typeof reqObj?.params?.protocolVersion === "string") {
      protocolVersion = reqObj.params.protocolVersion;
    }
    try {
      const headers = buildHeaders("application/json", "application/json, text/event-stream");
      if (sessionId) {
        headers["Mcp-Session-Id"] = sessionId;
      }
      if (protocolVersion) {
        headers["MCP-Protocol-Version"] = protocolVersion;
      }
      const res = await fetch(`${BASE_URL}/mcp`, {
        method: "POST",
        headers,
        body: trimmed,
      });
      const respSessionId = res.headers.get("mcp-session-id");
      if (respSessionId) {
        sessionId = respSessionId;
      }
      if (res.status === 202 || res.status === 204) {
        continue;
      }
      const rawOut = (await res.text()).trim();
      if (!rawOut) continue;

      const contentType = String(res.headers.get("content-type") || "").toLowerCase();
      const chunks = contentType.includes("text/event-stream") ? extractSsePayloads(rawOut) : [rawOut];
      for (const chunk of chunks) {
        if (res.status === 402) {
          process.stdout.write(formatMcp402Response(trimmed, chunk, res) + "\n");
        } else {
          process.stdout.write(augmentErechnungMcpResponse(trimmed, chunk) + "\n");
        }
      }
    } catch (err) {
      const id = reqObj?.id ?? null;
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
  console.log(`Liebreich Software CLI, Ed25519 Verifier & MCP Bridge (v${VERSION})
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
  liebreich cra [CVE-ID,...]             EU CRA Art. 14 / ENISA EUVD + CISA KEV + EPSS readiness check (< 32 KiB, Ed25519 signed)
                                         Flags: --cve <ID>, --product <name>, --repo-hash <8-64 hex>, --sbom, --lockfile, --cvd,
                                                --support-period, --update-signing, --srp-draft (honestly reports manual ENISA SRP)
  liebreich xrechnung-local <file>       100% ZERO-EGRESS offline XRechnung 3.0.2 / ZUGFeRD 2.3 / EN 16931 validator (alias: xrechnung)
  liebreich erechnung <file.xml|pdf>     XRechnung 3.0 (UBL/CII) & ZUGFeRD EN 16931 validation via RAM API (alias: erechnung-check)
  liebreich erechnung-check <file>       Alias for 'erechnung' (01.01.2027 German B2B e-invoice check)
  liebreich verify <file.json|->         Verify Ed25519 proof-carrying JSON report (--offline / --jwks <path> for local crypto)
  liebreich quote [sku] [--year] [--lang en|de] [--out quote.pdf]
                                         Download Ed25519-signed Corporate Net-14 Quote PDF (no card needed, § 19 UStG)
  liebreich wallet [product_id]          Start 1-tap Stripe checkout (default: agent-credits-19 = €19 / 2,000 Pro calls, § 19 UStG)
  liebreich claim <session> <token>      Claim live lb_live_... API key after 1-tap Stripe payment
  liebreich mcp                          Run stdio JSON-RPC 2.0 MCP bridge to ${BASE_URL}/mcp

Flags:
  --json                                 Output full raw JSON payload (stdout stays 100% pure JSON)
  --quiet                                Suppress optional upgrade / auditor-proof hints on stderr (or LIEBREICH_NO_HINTS=1)
  --offline                              For 'verify': verify Ed25519 signature strictly locally via JWKS (node:crypto)
  --jwks <path>                          For 'verify': local jwks.json file for air-gapped verification
  -h, --help                             Show this help message

Environment:
  LIEBREICH_API_KEY=<returned-key>       Optional Pro key (120 req/min + 100% unlocked fixes & contacts; sent via X-API-Key & Bearer)
                                         Free public tier requires no API key; optional upgrade: 'liebreich wallet' -> 'liebreich claim <session_id> <claim_token>'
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
    if (data.proof && typeof data.proof === "object") {
      console.log(`  Ed25519 Proof    : kid=${data.proof.kid} | sha256=${String(data.proof.payloadSha256 || "").slice(0, 16)}...`);
    }
    if (data.previewMode && data.gatedItemsCount > 0 && !NO_HINTS) {
      console.error(`\n  [Free Preview] ${data.gatedItemsCount} additional contacts/roles/tech signals masked.`);
      console.error(`  Unlock 2,000 Pro Enrichments (€19 one-time, never expires): run 'liebreich wallet' or 'liebreich quote api-pro-49 --year --out quote.pdf'`);
    }
  } else if (cmd === "audit") {
    const pil = data.pillars || {};
    console.log(`\n=== 360° EU Website Legal & Security Audit: ${data.url || data.domain} ===`);
    console.log(`  Overall Score : ${data.overallScore}/100 (${data.overallGrade}) | Total Findings: ${data.totalFindingCount}`);
    console.log(`  GDPR / TDDDG  : ${pil.dsgvo?.score ?? "—"}/100 (${pil.dsgvo?.grade || "—"}) | Fonts: ${pil.dsgvo?.externalFontCount ?? 0} | Trackers: ${pil.dsgvo?.eagerTrackerCount ?? 0}`);
    console.log(`  WCAG / BFSG   : ${pil.bfsg?.score ?? "—"}/100 (${pil.bfsg?.grade || "—"}) | Findings: ${pil.bfsg?.findingCount ?? 0} | § 14 Statement: ${pil.bfsg?.hasStatement}`);
    console.log(`  Imprint       : ${pil.impressum?.score ?? "—"}/100 | ${pil.impressum?.companyName || "—"}`);
    console.log(`  Cyber Hygiene : ${pil.cyber?.score ?? "—"}/100 (${pil.cyber?.grade || "—"}) | DMARC=${pil.cyber?.dmarcPolicy || "—"} | TLS=${pil.cyber?.tlsVersion || "—"}`);
    if (data.proof && typeof data.proof === "object") {
      console.log(`  Ed25519 Proof : kid=${data.proof.kid} | sha256=${String(data.proof.payloadSha256 || "").slice(0, 16)}...`);
    }
    if (data.quickFixCheckoutUrl) {
      console.log(`\n  Unlock all copy-paste HTML/server fixes (€39 one-time, ~15s): ${data.quickFixCheckoutUrl}`);
    }
  } else if (cmd === "cra") {
    console.log(`\n=== EU CRA Art. 14 & ENISA EUVD Readiness: ${data.craScore}/100 (${data.grade}) — ${data.complianceStatus} ===`);
    console.log(`  Matched CVEs     : ${data.matchedCveCount ?? 0} | Active Exploits: ${data.activeExploitsCount ?? 0} | High Priority: ${data.highPriorityCount ?? 0}`);
    console.log(`  ENISA SRP API    : ${data.enisaSrpSubmissionApiAvailable ? "YES" : "NOT AVAILABLE (manual EU Login + MFA required on portal.cra-srp.enisa.europa.eu)"}`);
    if (Array.isArray(data.degradedSources) && data.degradedSources.length) {
      console.log(`  Degraded Sources : ${data.degradedSources.join(", ")}`);
    }
    if (data.proof && typeof data.proof === "object") {
      console.log(`  Ed25519 Proof    : kid=${data.proof.kid} | sha256=${String(data.proof.payloadSha256 || "").slice(0, 16)}...`);
    }
  } else if (cmd === "verify") {
    console.log(`\n=== Ed25519 Proof-Carrying Attestation: ${data.valid ? "VALID" : "INVALID"} (${data.status}) ===`);
    console.log(`  Key ID (kid)     : ${data.kid || "—"}`);
    console.log(`  Issued At (UTC)  : ${data.issuedAtIso || "—"}`);
    console.log(`  Hash Match       : ${Boolean(data.hashMatch)} | Signature Valid: ${Boolean(data.signatureValid)}`);
    if (data.reason) {
      console.log(`  Failure Reason   : ${data.reason}`);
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
  if (remaining !== null && remaining !== undefined) {
    console.log(`  [Wallet Credits Remaining: ${remaining}]`);
  }
}

async function main() {
  const rawArgs = process.argv.slice(2);
  let asJson = false;
  let offline = false;
  let quiet = false;
  let jwksPath = null;
  let quoteYear = false;
  let quoteLang = "en";
  let quoteOut = null;
  const args = [];

  for (let i = 0; i < rawArgs.length; i += 1) {
    const a = rawArgs[i];
    if (a === "--json") {
      asJson = true;
    } else if (a === "--quiet") {
      quiet = true;
    } else if (a === "--offline") {
      offline = true;
    } else if (a === "--year" || a === "--annual") {
      quoteYear = true;
    } else if (a === "--lang" && rawArgs[i + 1]) {
      quoteLang = rawArgs[i + 1];
      i += 1;
    } else if (a === "--out" && rawArgs[i + 1]) {
      quoteOut = rawArgs[i + 1];
      i += 1;
    } else if (a === "--jwks") {
      jwksPath = rawArgs[i + 1] || null;
      i += 1;
    } else {
      args.push(a);
    }
  }

  const cmd = (args[0] || "").toLowerCase();

  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
    printHelp();
    process.exit(0);
  }

  if (cmd === "mcp") {
    await runStdioMcpBridge();
    return;
  }

  if (cmd === "xrechnung-local" || cmd === "xrechnung") {
    const subArgs = rawArgs.slice(rawArgs.findIndex((x) => x.toLowerCase() === cmd) + 1);
    process.exit(runLocalValidatorCli(subArgs));
  }

  if (cmd === "cra") {
    const craIdx = rawArgs.findIndex((x) => x.toLowerCase() === "cra");
    const craArgs = rawArgs.slice(craIdx + 1);
    const cveRe = /^CVE-\d{4}-\d{4,7}$/i;
    const repoHashRe = /^[0-9a-fA-F]{8,64}$/;
    const cves = [];
    const payload = {
      matchedCves: [],
      hasFormalSbom: false,
      hasPinnedLockfile: false,
      hasCvdPolicy: false,
      hasSupportPeriodDeclared: false,
      hasUpdateSigning: false,
      generateSrpDraft: false,
    };
    let repoHash = "";
    for (let i = 0; i < craArgs.length; i += 1) {
      const tok = craArgs[i];
      if (tok === "--json") continue;
      if (tok === "--sbom") payload.hasFormalSbom = true;
      else if (tok === "--lockfile") payload.hasPinnedLockfile = true;
      else if (tok === "--cvd") payload.hasCvdPolicy = true;
      else if (tok === "--support-period") payload.hasSupportPeriodDeclared = true;
      else if (tok === "--update-signing") payload.hasUpdateSigning = true;
      else if (tok === "--srp-draft") payload.generateSrpDraft = true;
      else if (tok === "--cve") {
        const val = String(craArgs[i + 1] || "");
        i += 1;
        for (const part of val.split(",")) {
          const clean = part.trim().toUpperCase();
          if (clean) cves.push(clean);
        }
      } else if (tok === "--product") {
        payload.productName = String(craArgs[i + 1] || "").trim().slice(0, 120);
        i += 1;
      } else if (tok === "--repo-hash") {
        repoHash = String(craArgs[i + 1] || "").trim();
        i += 1;
      } else if (tok.startsWith("-")) {
        console.error(`Unknown flag for 'cra': ${tok}`);
        process.exit(2);
      } else {
        for (const part of tok.split(",")) {
          const clean = part.trim().toUpperCase();
          if (clean) cves.push(clean);
        }
      }
    }
    const invalidCve = cves.find((c) => !cveRe.test(c));
    if (invalidCve) {
      console.error(`Invalid CVE ID rejected (zero-egress guard): ${invalidCve}`);
      process.exit(2);
    }
    if (repoHash && !repoHashRe.test(repoHash)) {
      console.error("Invalid --repo-hash: must be an anonymized 8-64 character hex digest.");
      process.exit(2);
    }
    payload.matchedCves = [...new Set(cves)].sort();
    const extraHeaders = repoHash ? { "X-Liebreich-Repo-Hash": repoHash } : {};
    const r = await postJson("/api/v1/cra-enisa-check", payload, { extraHeaders });
    if (!r.ok) {
      const hintOpts = { upgradeUrl: r.upgradeUrl, annualUpgradeUrl: r.annualUpgradeUrl, quotePdfUrl: r.quotePdfUrl, quiet };
      if (r.status === 429) {
        printQuotaUpgradeHint(r.status, r.data, r.retryAfter, hintOpts);
        console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
      } else {
        console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
        printQuotaUpgradeHint(r.status, r.data, r.retryAfter, hintOpts);
      }
      process.exit(r.status === 402 ? 3 : 1);
    }
    if (asJson) {
      console.log(JSON.stringify(r.data, null, 2));
    } else {
      printSummary("cra", r.data, r.remaining);
    }
    return;
  }

  if (cmd === "verify") {
    const targetPath = args[1];
    if (!targetPath) {
      console.error("Usage: liebreich verify <path-to-report.json | -> [--offline] [--jwks <jwks.json>]");
      process.exit(2);
    }
    let rawText;
    try {
      rawText = targetPath === "-" ? fs.readFileSync(0, "utf-8") : fs.readFileSync(targetPath, "utf-8");
    } catch (err) {
      console.error(`Could not read '${targetPath}': ${err.message}`);
      process.exit(2);
    }
    let doc;
    try {
      doc = JSON.parse(rawText);
    } catch (err) {
      console.error(`Invalid JSON in '${targetPath}': ${err.message}`);
      process.exit(2);
    }

    let result;
    if (offline || jwksPath) {
      let jwks;
      if (jwksPath) {
        jwks = JSON.parse(fs.readFileSync(jwksPath, "utf-8"));
      } else {
        const jwksUrl = (typeof doc?.proof?.jwksUrl === "string" && doc.proof.jwksUrl) || DEFAULT_JWKS_URL;
        const jres = await fetch(jwksUrl, { headers: { Accept: "application/json" } });
        if (!jres.ok) {
          console.error(`Failed to fetch JWKS (${jwksUrl}): HTTP ${jres.status}`);
          process.exit(1);
        }
        jwks = await jres.json();
      }
      result = verifyAttestationOffline(doc, jwks);
    } else {
      const r = await postJson("/api/v1/verify-attestation", doc, { includeAuth: false });
      if (!r.ok) {
        console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
        process.exit(1);
      }
      result = r.data;
    }

    if (asJson) console.log(JSON.stringify(result, null, 2));
    else printSummary("verify", result, null);
    process.exit(result?.valid ? 0 : 1);
  }

  if (cmd === "quote") {
    const sku = args[1] || "api-pro-49";
    let quoteUrl;
    try {
      quoteUrl = buildQuotePdfUrl(sku, { year: quoteYear, lang: quoteLang });
    } catch (err) {
      console.error(err.message);
      process.exit(2);
    }
    const outFile = quoteOut || `liebreich-quote-${sku}${quoteYear ? "-annual" : ""}.pdf`;
    const res = await fetch(quoteUrl, { method: "GET", headers: { Accept: "application/pdf", "User-Agent": `liebreich-cli/${VERSION}` } });
    if (!res.ok) {
      console.error(`Quote PDF HTTP ${res.status}: ${await res.text()}`);
      process.exit(1);
    }
    const pdfBuf = Buffer.from(await res.arrayBuffer());
    if (pdfBuf.subarray(0, 5).toString("latin1") !== "%PDF-") {
      console.error("Invalid quote response (expected %PDF- binary)");
      process.exit(1);
    }
    const tmpPath = `${outFile}.tmp.${process.pid}`;
    fs.writeFileSync(tmpPath, pdfBuf, { mode: 0o644 });
    fs.renameSync(tmpPath, outFile);
    const meta = {
      ok: true,
      sku,
      billingInterval: quoteYear ? "year" : "month",
      lang: String(quoteLang).toLowerCase() === "de" ? "de" : "en",
      file: outFile,
      bytes: pdfBuf.length,
      quoteRef: res.headers.get("x-liebreich-quote-ref") || null,
      ed25519Kid: res.headers.get("x-liebreich-ed25519-kid") || null,
      sha256: res.headers.get("x-content-sha256") || crypto.createHash("sha256").update(pdfBuf).digest("hex"),
      quoteUrl,
      corporateInvoiceUrl: DEFAULT_CORPORATE_INVOICE_URL,
    };
    if (asJson) {
      console.log(JSON.stringify(meta, null, 2));
    } else {
      console.log(`Saved Ed25519-signed Quote PDF: ${outFile} (${pdfBuf.length} B)`);
      console.log(`  Ref / Key ID : ${meta.quoteRef || "—"} | kid=${meta.ed25519Kid || "—"}`);
      console.log(`  SHA-256      : ${meta.sha256}`);
      console.log(`  Net-14 Form  : ${meta.corporateInvoiceUrl}`);
    }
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

  if (cmd === "erechnung" || cmd === "erechnung-check") {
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
      const retryAfter = res.headers.get("retry-after");
      const hintOpts = {
        upgradeUrl: res.headers.get("x-liebreich-upgrade-url"),
        annualUpgradeUrl: res.headers.get("x-liebreich-annual-upgrade-url"),
        quotePdfUrl: res.headers.get("x-liebreich-quote-pdf-url"),
        quiet,
      };
      if (res.status === 429) {
        printQuotaUpgradeHint(res.status, data, retryAfter, hintOpts);
        console.error(`Error HTTP ${res.status}:`, JSON.stringify(data, null, 2));
      } else {
        console.error(`Error HTTP ${res.status}:`, JSON.stringify(data, null, 2));
        printQuotaUpgradeHint(res.status, data, retryAfter, hintOpts);
      }
      process.exit(res.status === 402 ? 3 : 1);
    }
    console.log(JSON.stringify(data, null, 2));
    if (!quiet && !NO_HINTS && erechnungPayloadRejected(data)) {
      console.error(ERECHNUNG_FIX_HINT);
    }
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
    const hintOpts = { upgradeUrl: r.upgradeUrl, annualUpgradeUrl: r.annualUpgradeUrl, quotePdfUrl: r.quotePdfUrl, quiet };
    if (r.status === 429) {
      printQuotaUpgradeHint(r.status, r.data, r.retryAfter, hintOpts);
      console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
    } else {
      console.error(`Error HTTP ${r.status}:`, JSON.stringify(r.data, null, 2));
      printQuotaUpgradeHint(r.status, r.data, r.retryAfter, hintOpts);
    }
    process.exit(r.status === 402 ? 3 : 1);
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
