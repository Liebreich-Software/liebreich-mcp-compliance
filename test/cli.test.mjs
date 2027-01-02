import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(__dirname, "../bin/liebreich.mjs");
const ERECHNUNG_FIX_HINT = "Rejected e-invoice? €19 Batch-25 GoBD ZIP / KoSIT v1.6.3 Report -> https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?paket=erechnung-batch25-19#batch25-root | Hosted API (€19 / 2,000 calls or €49/mo Pro, Ed25519 proof): https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=cli#instant-checkout | €390 48h export fix (final, § 19 UStG) -> https://liebreichsoftware.com/de/e-rechnung-48h-fix/ | Study: https://liebreichsoftware.com/studien/kosit-xrechnung-2027-validator-benchmark/ | No card? Run: liebreich quote api-pro-49 --year --out quote.pdf";

async function withMockServer(handler, fn) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function runCli(args, { input = "", env = process.env, timeout = 10000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, ...args], { env });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`CLI timed out after ${timeout}ms`));
    }, timeout);
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (status) => {
      clearTimeout(timer);
      resolve({ status, stdout, stderr });
    });
    child.stdin.end(input);
  });
}

function makeSignedReportFixture() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  const jwkPub = publicKey.export({ format: "jwk" });
  const kid = "lb-ed25519-nodetest01";
  const jwks = {
    keys: [{ kty: "OKP", crv: "Ed25519", use: "sig", alg: "EdDSA", kid, x: jwkPub.x }],
  };
  const doc = {
    tool: "bfsg-check",
    url: "https://liebreichsoftware.com",
    accessibilityScore: 100,
    grade: "A+",
    findingCount: 0,
    cached: false,
  };
  const stripped = {
    accessibilityScore: 100,
    findingCount: 0,
    grade: "A+",
    tool: "bfsg-check",
    url: "https://liebreichsoftware.com",
  };
  const sha = crypto.createHash("sha256").update(Buffer.from(JSON.stringify(stripped), "utf8")).digest("hex");
  const issuedAtIso = "2026-11-29T12:00:00Z";
  const sigInput = Buffer.from(`liebreich-attestation-v1\n${kid}\n${issuedAtIso}\n${sha}`, "utf8");
  const sigB64u = crypto.sign(null, sigInput, privateKey).toString("base64url");
  doc.proof = {
    alg: "Ed25519",
    kid,
    issuedAtIso,
    payloadSha256: sha,
    signatureB64u: sigB64u,
    jwksUrl: "https://liebreichsoftware.com/.well-known/jwks.json",
    verifyUrl: "https://liebreichsoftware.com/verify/",
  };
  return { doc, jwks };
}

test("CLI --help prints commands including verify cleanly", () => {
  const out = execFileSync(process.execPath, [CLI, "--help"], { encoding: "utf-8" });
  assert.match(out, /liebreich enrich <domain>/);
  assert.match(out, /liebreich verify <file\.json\|->/);
  assert.match(out, /liebreich wallet/);
  assert.match(out, /liebreich mcp/);
});

test("CLI unknown command exits with status 2", () => {
  const res = spawnSync(process.execPath, [CLI, "nonexistent-cmd"], { encoding: "utf-8" });
  assert.equal(res.status, 2);
  assert.match(res.stderr, /Unknown command/);
});

test("CLI verify --jwks validates genuine Ed25519 proof and cached replay, rejects 1-bit tampering", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lb-verify-"));
  try {
    const { doc, jwks } = makeSignedReportFixture();
    const jwksPath = path.join(tmpDir, "jwks.json");
    const validPath = path.join(tmpDir, "valid.json");
    const replayPath = path.join(tmpDir, "replay.json");
    const tamperedPath = path.join(tmpDir, "tampered.json");
    const badSigPath = path.join(tmpDir, "badsig.json");

    fs.writeFileSync(jwksPath, JSON.stringify(jwks));
    fs.writeFileSync(validPath, JSON.stringify(doc));
    fs.writeFileSync(replayPath, JSON.stringify({ ...doc, cached: true }));
    fs.writeFileSync(tamperedPath, JSON.stringify({ ...doc, accessibilityScore: 99 }));
    const badSig = (doc.proof.signatureB64u[0] === "A" ? "B" : "A") + doc.proof.signatureB64u.slice(1);
    fs.writeFileSync(badSigPath, JSON.stringify({ ...doc, proof: { ...doc.proof, signatureB64u: badSig } }));

    const rOk = spawnSync(process.execPath, [CLI, "verify", validPath, "--jwks", jwksPath, "--json"], { encoding: "utf-8" });
    assert.equal(rOk.status, 0, rOk.stderr);
    const jOk = JSON.parse(rOk.stdout);
    assert.equal(jOk.valid, true);
    assert.equal(jOk.status, "VALID");

    const rRep = spawnSync(process.execPath, [CLI, "verify", replayPath, "--jwks", jwksPath, "--json"], { encoding: "utf-8" });
    assert.equal(rRep.status, 0, rRep.stderr);
    assert.equal(JSON.parse(rRep.stdout).valid, true);

    const rTamp = spawnSync(process.execPath, [CLI, "verify", tamperedPath, "--jwks", jwksPath, "--json"], { encoding: "utf-8" });
    assert.equal(rTamp.status, 1);
    const jTamp = JSON.parse(rTamp.stdout);
    assert.equal(jTamp.valid, false);
    assert.equal(jTamp.status, "TAMPERED");
    assert.equal(jTamp.reason, "payload_hash_mismatch");

    const rBadSig = spawnSync(process.execPath, [CLI, "verify", badSigPath, "--jwks", jwksPath, "--json"], { encoding: "utf-8" });
    assert.equal(rBadSig.status, 1);
    const jBadSig = JSON.parse(rBadSig.stdout);
    assert.equal(jBadSig.valid, false);
    assert.equal(jBadSig.reason, "invalid_signature");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("CLI erechnung prints red-only fix hint on stderr without corrupting JSON stdout", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lb-erechnung-cli-"));
  try {
    const redPath = path.join(tmpDir, "red.xml");
    const greenPath = path.join(tmpDir, "green.xml");
    fs.writeFileSync(redPath, "<Invoice><ID>INV-RED</ID></Invoice>");
    fs.writeFileSync(greenPath, "<Invoice><ID>INV-GREEN</ID></Invoice>");

    await withMockServer(async (req, res) => {
      const body = await readRequestBody(req);
      if (!req.url?.startsWith("/api/v1/erechnung-check")) {
        res.writeHead(404, { "connection": "close" }).end(JSON.stringify({ error: "not_found" }));
        return;
      }
      const rejected = body.includes("INV-RED");
      res.writeHead(200, { "content-type": "application/json", "connection": "close" });
      res.end(JSON.stringify({
        validEn16931: !rejected,
        complianceStatus: rejected ? "INVALID" : "VALID",
        profile: "XRechnung 3.0",
        score: rejected ? 0 : 100,
        criticalCount: rejected ? 1 : 0,
        findings: rejected ? [{ ruleId: "BR-DE-01", severity: "critical", title: "Missing buyer reference" }] : [],
      }));
    }, async (baseUrl) => {
      const env = { ...process.env, LIEBREICH_BASE_URL: baseUrl };
      const red = await runCli(["--json", "erechnung", redPath], { env });
      assert.equal(red.status, 0);
      assert.equal(JSON.parse(red.stdout).validEn16931, false);
      assert.ok(!red.stdout.includes(ERECHNUNG_FIX_HINT));
      assert.equal(red.stderr, `${ERECHNUNG_FIX_HINT}\n`);

      const green = await runCli(["--json", "erechnung", greenPath], { env });
      assert.equal(green.status, 0);
      assert.equal(JSON.parse(green.stdout).validEn16931, true);
      assert.ok(!green.stdout.includes(ERECHNUNG_FIX_HINT));
      assert.ok(!green.stderr.includes(ERECHNUNG_FIX_HINT));
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("stdio MCP bridge appends red-only e-invoice remediation text content", async () => {
  await withMockServer(async (req, res) => {
    const body = await readRequestBody(req);
    const rpc = JSON.parse(body);
    const xml = String(rpc.params?.arguments?.xml || "");
    const rejected = xml.includes("INV-RED");
    const payload = {
      validEn16931: !rejected,
      complianceStatus: rejected ? "INVALID" : "VALID",
      profile: "XRechnung 3.0",
      score: rejected ? 0 : 100,
      criticalCount: rejected ? 1 : 0,
      findings: rejected ? [{ ruleId: "BR-DE-01", severity: "critical", title: "Missing buyer reference" }] : [],
    };
    res.writeHead(200, { "content-type": "application/json", "connection": "close" });
    res.end(JSON.stringify({
      jsonrpc: "2.0",
      id: rpc.id,
      result: {
        content: [{ type: "text", text: JSON.stringify(payload) }],
        structuredContent: payload,
      },
    }));
  }, async (baseUrl) => {
    const makeCall = (id, xml) => JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "validate_erechnung_xml", arguments: { xml } },
    });
    const input = `${makeCall(1, "<Invoice><ID>INV-RED</ID></Invoice>")}\n${makeCall(2, "<Invoice><ID>INV-GREEN</ID></Invoice>")}\n`;
    const res = await runCli(["mcp"], {
      input,
      env: { ...process.env, LIEBREICH_BASE_URL: baseUrl },
    });

    assert.equal(res.status, 0, res.stderr);
    const lines = res.stdout.trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(lines.length, 2);
    assert.equal(lines[0].result.content.length, 2);
    assert.equal(lines[0].result.content.at(-1).text, ERECHNUNG_FIX_HINT);
    assert.equal(lines[0].result._meta.engine, "hosted-mcp-bridge");
    assert.equal(lines[0].result._meta.hostedCertification.prepaidUrl, "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=xrechnung-local#instant-checkout");
    assert.equal(lines[1].result.content.length, 1);
    assert.equal(lines[1].result._meta.engine, "hosted-mcp-bridge");
    assert.ok(!JSON.stringify(lines[1]).includes(ERECHNUNG_FIX_HINT));
  });
});

test("CLI stdio MCP bridge proxies live initialize & tools/list (15 tools)", () => {
  const payload =
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "cli-test", version: "1.3.1" } },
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
  assert.ok(lines[1].result.tools.length >= 15);
  assert.ok(lines[1].result.tools.some((t) => t.name === "enrich_b2b_company"));
  assert.ok(lines[1].result.tools.some((t) => t.name === "audit_cra_enisa_readiness"));
});

test("CLI cra sends zero-egress CVE payload + X-Liebreich-Repo-Hash and rejects bad inputs", async () => {
  let capturedBody = null;
  let capturedRepoHash = null;
  await withMockServer(async (req, res) => {
    capturedRepoHash = req.headers["x-liebreich-repo-hash"] || null;
    capturedBody = JSON.parse(await readRequestBody(req));
    res.writeHead(200, { "content-type": "application/json", "connection": "close" });
    res.end(JSON.stringify({
      tool: "cra-enisa-check",
      craScore: 65,
      grade: "F",
      complianceStatus: "ARTICLE_14_IMMEDIATE_24H",
      matchedCveCount: 1,
      activeExploitsCount: 1,
      highPriorityCount: 0,
      degradedSources: [],
      enisaSrpSubmissionApiAvailable: false,
      proof: { alg: "Ed25519", kid: "lb-ed25519-test", payloadSha256: "a".repeat(64) },
    }));
  }, async (baseUrl) => {
    const env = { ...process.env, LIEBREICH_BASE_URL: baseUrl };
    const rOk = await runCli(
      ["cra", "CVE-2024-3400", "--sbom", "--lockfile", "--cvd", "--product", "demo", "--repo-hash", "deadbeef01234567", "--json"],
      { env }
    );
    assert.equal(rOk.status, 0, rOk.stderr);
    assert.equal(capturedRepoHash, "deadbeef01234567");
    assert.deepEqual(capturedBody.matchedCves, ["CVE-2024-3400"]);
    assert.equal(capturedBody.hasFormalSbom, true);
    assert.equal(capturedBody.hasPinnedLockfile, true);
    assert.equal(capturedBody.hasCvdPolicy, true);
    assert.equal(capturedBody.productName, "demo");
    assert.equal("privatePackages" in capturedBody, false);
    assert.equal(JSON.parse(rOk.stdout).enisaSrpSubmissionApiAvailable, false);

    const rTxt = await runCli(["cra", "CVE-2024-3400"], { env });
    assert.equal(rTxt.status, 0, rTxt.stderr);
    assert.match(rTxt.stdout, /NOT AVAILABLE \(manual EU Login \+ MFA/);

    const rBadCve = await runCli(["cra", "not-a-cve"], { env });
    assert.equal(rBadCve.status, 2);
    assert.match(rBadCve.stderr, /Invalid CVE ID/);

    const rBadHash = await runCli(["cra", "CVE-2024-3400", "--repo-hash", "bad-secret!"], { env });
    assert.equal(rBadHash.status, 2);
    assert.match(rBadHash.stderr, /Invalid --repo-hash/);
  });
});

test("CLI erechnung-check alias and HTTP 429 self-serve upgrade hint", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lb-429-cli-"));
  try {
    const redPath = path.join(tmpDir, "red.xml");
    fs.writeFileSync(redPath, "<Invoice><ID>INV-RED</ID></Invoice>");

    await withMockServer(async (req, res) => {
      if (req.url?.startsWith("/api/v1/erechnung-check")) {
        assert.equal(req.headers["x-api-key"], "lb_live_cli_key_123");
        res.writeHead(200, { "content-type": "application/json", "connection": "close" });
        res.end(JSON.stringify({ validEn16931: false, score: 0, findings: [{ ruleId: "BR-DE-15", severity: "critical" }] }));
        return;
      }
      if (req.url?.startsWith("/api/v1/domain-audit")) {
        res.writeHead(402, { "content-type": "application/json", "connection": "close" });
        res.end(JSON.stringify({ error: { code: "credits_exhausted", message: "No credits left." } }));
        return;
      }
      res.writeHead(429, { "content-type": "application/json", "retry-after": "15", "connection": "close" });
      res.end(JSON.stringify({
        error: { code: "rate_limited", message: "Public demo rate limit (8 req/min) exceeded." },
        _upgrade: { credits_checkout_url: "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=mcp" },
      }));
    }, async (baseUrl) => {
      const env = { ...process.env, LIEBREICH_BASE_URL: baseUrl, LIEBREICH_API_KEY: "lb_live_cli_key_123" };
      const aliasRes = await runCli(["--json", "erechnung-check", redPath], { env });
      assert.equal(aliasRes.status, 0);
      assert.equal(JSON.parse(aliasRes.stdout).validEn16931, false);
      assert.equal(aliasRes.stderr, `${ERECHNUNG_FIX_HINT}\n`);

      const rlRes = await runCli(["enrich", "stripe.com"], { env: { ...process.env, LIEBREICH_BASE_URL: baseUrl } });
      assert.equal(rlRes.status, 1);
      assert.ok(rlRes.stderr.startsWith("Retry-After: 15s\n"), `Expected Retry-After first, got: ${rlRes.stderr}`);
      assert.match(rlRes.stderr, /no API key/i);
      assert.match(rlRes.stderr, /credits does not fix temporary worker capacity/i);
      assert.match(rlRes.stderr, /agent-credits-19/);
      assert.match(rlRes.stderr, /approvalUrl/);
      assert.doesNotMatch(rlRes.stderr, /export LIEBREICH_API_KEY="lb_live_/);
      assert.doesNotMatch(rlRes.stderr, /lb_live_\.\.\./);

      const p402Res = await runCli(["domain", "stripe.com"], { env: { ...process.env, LIEBREICH_BASE_URL: baseUrl } });
      assert.equal(p402Res.status, 3);
      assert.match(p402Res.stderr, /agent-credits-19/);
      assert.doesNotMatch(p402Res.stderr, /export LIEBREICH_API_KEY="lb_live_/);
      assert.doesNotMatch(p402Res.stderr, /lb_live_\.\.\./);
    });
    await withMockServer(async (_req, res) => {
      res.writeHead(429, { "content-type": "application/json", "connection": "close" });
      res.end(JSON.stringify({ error: { code: "rate_limited", message: "Busy." } }));
    }, async (baseUrl) => {
      const rlNoHdr = await runCli(["enrich", "stripe.com"], { env: { ...process.env, LIEBREICH_BASE_URL: baseUrl } });
      assert.equal(rlNoHdr.status, 1);
      assert.ok(rlNoHdr.stderr.startsWith("Retry-After: wait briefly before retrying (header not provided)\n"));
      assert.match(rlNoHdr.stderr, /no API key/i);
      assert.doesNotMatch(rlNoHdr.stderr, /lb_live_\.\.\./);
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


test("xrechnung-local zero-egress validator passes valid UBL/CII/ZUGFeRD-PDF and catches broken XML + XXE RED", async () => {
  const zlib = await import("node:zlib");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lb-xr-local-"));
  try {
    const validXml = `<?xml version="1.0" encoding="UTF-8"?>
<ubl:Invoice xmlns:ubl="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</cbc:CustomizationID>
  <cbc:ID>RE-2027-100</cbc:ID>
  <cbc:IssueDate>2027-01-05</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cbc:BuyerReference>991-12345-73</cbc:BuyerReference>
  <cac:AccountingSupplierParty><cac:Party>
    <cac:PostalAddress><cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
    <cac:PartyTaxScheme><cbc:CompanyID>DE123456789</cbc:CompanyID></cac:PartyTaxScheme>
    <cac:PartyLegalEntity><cbc:RegistrationName>Liebreich GmbH</cbc:RegistrationName></cac:PartyLegalEntity>
    <cac:Contact><cbc:Name>Max</cbc:Name><cbc:Telephone>+49 30 123456</cbc:Telephone><cbc:ElectronicMail>billing@example.de</cbc:ElectronicMail></cac:Contact>
  </cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party>
    <cac:PostalAddress><cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
    <cac:PartyLegalEntity><cbc:RegistrationName>Kunde AG</cbc:RegistrationName></cac:PartyLegalEntity>
  </cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentMeansCode>58</cbc:PaymentMeansCode><cac:PayeeFinancialAccount><cbc:ID>DE89370400440532013000</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="EUR">19.00</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount>100.00</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount>100.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount>119.00</cbc:TaxInclusiveAmount><cbc:PayableAmount>119.00</cbc:PayableAmount></cac:LegalMonetaryTotal>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount>100.00</cbc:LineExtensionAmount></cac:InvoiceLine>
</ubl:Invoice>`;

    const brokenXml = validXml
      .replace("991-12345-73", "991-12345-99")
      .replace("DE89370400440532013000", "DE00370400440532013000")
      .replace("<cbc:TaxInclusiveAmount>119.00</cbc:TaxInclusiveAmount>", "<cbc:TaxInclusiveAmount>125.00</cbc:TaxInclusiveAmount>");

    const xxeXml = `<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><Invoice/>`;

    const validPath = path.join(tmpDir, "valid.xml");
    const brokenPath = path.join(tmpDir, "broken.xml");
    const xxePath = path.join(tmpDir, "xxe.xml");
    const pdfPath = path.join(tmpDir, "zugferd.pdf");

    fs.writeFileSync(validPath, validXml);
    fs.writeFileSync(brokenPath, brokenXml);
    fs.writeFileSync(xxePath, xxeXml);
    const pdfBuf = Buffer.concat([
      Buffer.from("%PDF-1.7\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n", "latin1"),
      zlib.deflateSync(Buffer.from(validXml, "utf8")),
      Buffer.from("\nendstream\nendobj\n%%EOF\n", "latin1"),
    ]);
    fs.writeFileSync(pdfPath, pdfBuf);

    // Must work with dead BASE_URL to prove 100% ZERO-EGRESS
    const offlineEnv = { ...process.env, LIEBREICH_BASE_URL: "http://127.0.0.1:1" };

    const rValid = await runCli(["xrechnung-local", validPath, "--json"], { env: offlineEnv });
    assert.equal(rValid.status, 0, rValid.stderr);
    const jValid = JSON.parse(rValid.stdout);
    assert.equal(jValid.valid, true);
    assert.equal(jValid.zeroEgress, true);
    assert.equal(jValid._meta.engine, "local-preflight-zero-egress");
    assert.match(jValid._meta.hostedCertification.noteEn, /2,000 calls/);
    assert.match(jValid._meta.hostedCertification.noteDe, /2\.000 Calls/);
    assert.equal(jValid.benchmarkStudyUrl, "https://liebreichsoftware.com/studien/kosit-xrechnung-2027-validator-benchmark/");
    const rNoHint = await runCli(["xrechnung-local", validPath, "--json"], { env: { ...offlineEnv, LIEBREICH_NO_HINTS: "1" } });
    assert.equal(JSON.parse(rNoHint.stdout)._meta, undefined);
    assert.equal(rNoHint.stderr, "");

    const rPdf = await runCli(["xrechnung-local", pdfPath, "--json"], { env: offlineEnv });
    assert.equal(rPdf.status, 0, rPdf.stderr);
    const jPdf = JSON.parse(rPdf.stdout);
    assert.equal(jPdf.valid, true);
    assert.match(jPdf.syntax, /ZUGFeRD\/Factur-X PDF/);

    const rBroken = await runCli(["xrechnung-local", brokenPath, "--json"], { env: offlineEnv });
    assert.equal(rBroken.status, 1);
    const jBroken = JSON.parse(rBroken.stdout);
    const ids = new Set(jBroken.findings.map((f) => f.rule_id));
    assert.ok(ids.has("BR-DE-15-CHECKSUM"));
    assert.ok(ids.has("IBAN-MOD97"));
    assert.ok(ids.has("BR-CO-15"));
    const byId = Object.fromEntries(jBroken.findings.map((f) => [f.rule_id, f]));
    assert.equal(byId["BR-DE-15-CHECKSUM"].doc_url, "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-15-leitweg-id/");
    assert.equal(byId["IBAN-MOD97"].doc_url, "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-1-zahlungsbedingungen/");
    assert.equal(byId["BR-CO-15"].doc_url, "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-15/");
    assert.equal(jBroken.kositReportUrl, "https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#kosit-bridge-title");
    assert.equal(jBroken.fixPackUrl, "https://liebreichsoftware.com/de/e-rechnung-48h-fix/");
    assert.match(rBroken.stderr, /xrechnung-zugferd-pruefen\/\?paket=erechnung-batch25-19#batch25-root/);
    assert.match(rBroken.stderr, /\/de\/e-rechnung-48h-fix\//);
    assert.ok(!rBroken.stderr.includes("#kosit-pro-panel"));
    assert.match(rBroken.stderr, /\/de\/e-rechnung-48h-fix\//);
    assert.match(rBroken.stderr, /§ 19 UStG/);
    assert.ok(!/offiziell\w*\s+kosit|official\s+kosit/i.test(rBroken.stderr));

    const rBrokenText = await runCli(["xrechnung-local", brokenPath], { env: offlineEnv });
    assert.equal(rBrokenText.status, 1);
    assert.match(rBrokenText.stdout, /Docs: https:\/\/liebreichsoftware\.com\/tools\/de\/xrechnung-fehler\/br-de-15-leitweg-id\//);
    assert.match(rBrokenText.stdout, /Docs: https:\/\/liebreichsoftware\.com\/tools\/de\/xrechnung-fehler\/br-co-15\//);

    const rXxe = await runCli(["xrechnung-local", xxePath, "--json"], { env: offlineEnv });
    assert.equal(rXxe.status, 1);
    const jXxe = JSON.parse(rXxe.stdout);
    assert.equal(jXxe.findings[0].rule_id, "XML-XXE-GUARD");
    assert.equal(jXxe.findings[0].doc_url, "https://liebreichsoftware.com/tools/de/xrechnung-fehler/");

    // Cheater-RED contextual rule-to-URL resolver unit verification (all 8 live URLs)
    const { resolveRuleDocUrl } = await import("../bin/xrechnung-local.mjs");
    assert.equal(resolveRuleDocUrl("BR-CO-10"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/");
    assert.equal(resolveRuleDocUrl("BR-CO-15"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-15/");
    assert.equal(resolveRuleDocUrl("BR-DE-21"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-21/");
    assert.equal(resolveRuleDocUrl("NO_SCENARIO_MATCHED"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-21/");
    assert.equal(resolveRuleDocUrl("PEPPOL-EN16931-R008"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/peppol-en16931-r008/");
    assert.equal(resolveRuleDocUrl("CUSTOM", "Empty element found"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/peppol-en16931-r008/");
    assert.notEqual(resolveRuleDocUrl("BR-CO-15"), resolveRuleDocUrl("BR-CO-10"));
    assert.equal(resolveRuleDocUrl("BR-DE-1"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-1-zahlungsbedingungen/");
    assert.equal(resolveRuleDocUrl("BR-DE-2"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-2-verkaeufer-kontakt/");
    assert.equal(resolveRuleDocUrl("BR-DE-15"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-15-leitweg-id/");
    assert.equal(resolveRuleDocUrl("ZUGFERD-NO-XML"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/zugferd-pdfa3-fehler/");
    assert.equal(resolveRuleDocUrl("PDF/A-3"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/zugferd-pdfa3-fehler/");
    assert.equal(resolveRuleDocUrl("DATEV"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/datev-lexware-sevdesk-abgelehnt/");
    assert.equal(resolveRuleDocUrl("UNKNOWN-RULE", "Lexware export rejected"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/datev-lexware-sevdesk-abgelehnt/");
    assert.equal(resolveRuleDocUrl("UNKNOWN-RULE", "sevDesk import"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/datev-lexware-sevdesk-abgelehnt/");
    assert.equal(resolveRuleDocUrl("PFLICHT-2027"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/pflicht-2027-800000-euro-check/");
    assert.equal(resolveRuleDocUrl("BR-DE-17"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/");
    assert.notEqual(resolveRuleDocUrl("BR-DE-15"), resolveRuleDocUrl("BR-DE-1"));
    assert.equal(resolveRuleDocUrl("BR-S-08"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-s-08/");
    assert.equal(resolveRuleDocUrl("BR-CO-17"), "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-17/");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Cheater-RED: exact 1-cent BR-CO-10, BR-S-08 (BG-20/BG-21), BR-CO-17/BR-S-09 & zero-PII --erp-ticket", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lb-brco10-erp-"));
  try {
    const mkInv = ({ id, seller, linesXml, acXml = "", bt106, bt107 = "", bt109, bt116, bt117 = "7.51", bt112, bt115 }) => `<?xml version="1.0" encoding="UTF-8"?>
<ubl:Invoice xmlns:ubl="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</cbc:CustomizationID>
  <cbc:ID>${id}</cbc:ID>
  <cbc:IssueDate>2026-12-26</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cbc:BuyerReference>991-12345-73</cbc:BuyerReference>
  <cac:AccountingSupplierParty><cac:Party>
    <cac:PostalAddress><cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
    <cac:PartyTaxScheme><cbc:CompanyID>DE999999999</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>
    <cac:PartyLegalEntity><cbc:RegistrationName>${seller}</cbc:RegistrationName></cac:PartyLegalEntity>
    <cac:Contact><cbc:Name>Support</cbc:Name><cbc:Telephone>+49 30 000000</cbc:Telephone><cbc:ElectronicMail>secret-person@private-corp.example</cbc:ElectronicMail></cac:Contact>
  </cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party>
    <cac:PostalAddress><cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
    <cac:PartyLegalEntity><cbc:RegistrationName>Secret Buyer AG</cbc:RegistrationName></cac:PartyLegalEntity>
  </cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentMeansCode>58</cbc:PaymentMeansCode><cac:PayeeFinancialAccount><cbc:ID>DE89370400440532013000</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  ${acXml}
  <cac:TaxTotal><cbc:TaxAmount currencyID="EUR">${bt117}</cbc:TaxAmount>
    <cac:TaxSubtotal><cbc:TaxableAmount currencyID="EUR">${bt116}</cbc:TaxableAmount><cbc:TaxAmount currencyID="EUR">${bt117}</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>19</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="EUR">${bt106}</cbc:LineExtensionAmount>
    ${bt107 ? `<cbc:AllowanceTotalAmount currencyID="EUR">${bt107}</cbc:AllowanceTotalAmount>` : ""}
    <cbc:TaxExclusiveAmount currencyID="EUR">${bt109}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="EUR">${bt112}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="EUR">${bt115}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  ${linesXml}
</ubl:Invoice>`;
    const mkLine = (idx, amt) => `<cac:InvoiceLine><cbc:ID>${idx}</cbc:ID><cbc:LineExtensionAmount currencyID="EUR">${amt}</cbc:LineExtensionAmount><cac:Item><cbc:Name>P${idx}</cbc:Name><cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>19</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory></cac:Item></cac:InvoiceLine>`;
    const linesFail = [mkLine(1, "6.68"), mkLine(2, "13.36"), mkLine(3, "24.79"), mkLine(4, "-4.49"), mkLine(5, "-0.81")].join("");
    const linesPos = [mkLine(1, "6.68"), mkLine(2, "13.36"), mkLine(3, "24.79")].join("");
    const acBg20 = `<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:Amount currencyID="EUR">4.49</cbc:Amount><cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>19</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory></cac:AllowanceCharge><cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:Amount currencyID="EUR">0.81</cbc:Amount><cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>19</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory></cac:AllowanceCharge>`;

    const brCo10FailPath = path.join(tmpDir, "private_invoice_brco10_fail.xml");
    const brCo10OkPath = path.join(tmpDir, "brco10_ok.xml");
    const brS08FailPath = path.join(tmpDir, "brs08_fail.xml");
    const brS08OkPath = path.join(tmpDir, "brs08_ok.xml");

    fs.writeFileSync(brCo10FailPath, mkInv({ id: "SECRET-INV-998877", seller: "Confidential Corp GmbH", linesXml: linesFail, bt106: "39.54", bt109: "39.54", bt116: "39.54", bt112: "47.05", bt115: "47.05" }));
    fs.writeFileSync(brCo10OkPath, mkInv({ id: "OK-1", seller: "Muster GmbH", linesXml: linesPos, acXml: acBg20, bt106: "44.83", bt107: "5.30", bt109: "39.53", bt116: "39.53", bt112: "47.04", bt115: "47.04" }));
    fs.writeFileSync(brS08FailPath, mkInv({ id: "S08-FAIL", seller: "Confidential Corp GmbH", linesXml: linesPos, acXml: acBg20, bt106: "44.83", bt107: "5.30", bt109: "39.53", bt116: "44.83", bt112: "47.04", bt115: "47.04" }));
    fs.writeFileSync(brS08OkPath, mkInv({ id: "S08-OK", seller: "Muster GmbH", linesXml: linesPos, acXml: acBg20, bt106: "44.83", bt107: "5.30", bt109: "39.53", bt116: "39.53", bt112: "47.04", bt115: "47.04" }));

    const offlineEnv = { ...process.env, LIEBREICH_BASE_URL: "http://127.0.0.1:1" };

    const rFail10 = await runCli(["xrechnung-local", brCo10FailPath, "--json"], { env: offlineEnv });
    assert.equal(rFail10.status, 1);
    const ids10 = new Set(JSON.parse(rFail10.stdout).findings.map((f) => f.rule_id));
    assert.ok(ids10.has("BR-CO-10"), "Must catch exact 1-cent BR-CO-10 (39.53 vs 39.54)");
    assert.ok(ids10.has("BR-S-08"), "Must catch BR-S-08 when BT-116=39.54 != 39.53");

    const rOk10 = await runCli(["xrechnung-local", brCo10OkPath, "--json"], { env: offlineEnv });
    assert.equal(rOk10.status, 0, rOk10.stdout);

    const rFail08 = await runCli(["xrechnung-local", brS08FailPath, "--json"], { env: offlineEnv });
    assert.equal(rFail08.status, 1);
    const ids08 = new Set(JSON.parse(rFail08.stdout).findings.map((f) => f.rule_id));
    assert.ok(ids08.has("BR-S-08"));
    assert.ok(ids08.has("BR-CO-17"));
    assert.ok(ids08.has("BR-S-09"));

    const rOk08 = await runCli(["xrechnung-local", brS08OkPath, "--json"], { env: offlineEnv });
    assert.equal(rOk08.status, 0, rOk08.stdout);

    // --erp-ticket MUST contain rule codes, ZIP URL, 19 EUR diagnose link, and ZERO PII / path / customer amounts
    const rTicket = await runCli(["xrechnung-local", "--erp-ticket", brCo10FailPath], { env: offlineEnv });
    assert.equal(rTicket.status, 1);
    assert.match(rTicket.stdout, /BR-CO-10/);
    assert.match(rTicket.stdout, /BR-S-08/);
    assert.match(rTicket.stdout, /https:\/\/liebreichsoftware\.com\/downloads\/BR-CO-10-reproducer\.zip/);
    assert.match(rTicket.stdout, /https:\/\/liebreichsoftware\.com\/downloads\/BR-S-08-reproducer\.zip/);
    assert.match(rTicket.stdout, /code=BR-CO-10&src=erp-ticket#diagnose-ohne-rechnung/);
    for (const secret of [tmpDir, "private_invoice_brco10_fail", "SECRET-INV-998877", "Confidential Corp GmbH", "Secret Buyer AG", "secret-person@private-corp.example", "DE89370400440532013000", "DE999999999", "39.53", "39.54", "47.05"]) {
      assert.ok(!rTicket.stdout.includes(secret), `--erp-ticket leaked forbidden token: ${secret}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Directory metadata (server.json, glama.json, smithery.yaml) and turnkey configs are valid and drift-free", () => {
  const repoRoot = path.resolve(__dirname, "..");

  // 1. Official MCP Registry server.json constraints (2025-12-11 schema)
  const serverJson = JSON.parse(fs.readFileSync(path.join(repoRoot, "server.json"), "utf8"));
  assert.equal(serverJson.name, "com.liebreichsoftware/compliance");
  assert.ok(serverJson.description.length > 0 && serverJson.description.length <= 100, `server.json description exceeds 100 chars: ${serverJson.description.length}`);
  assert.equal(serverJson.packages[0].runtimeHint, "npx");
  assert.ok(serverJson.packages[0].packageArguments.some((a) => a.type === "positional" && a.value === "mcp"));
  assert.equal(serverJson.remotes[0].type, "streamable-http");
  assert.equal(serverJson.remotes[0].url, "https://liebreichsoftware.com/api/v1/mcp");
  assert.equal(serverJson.version, "1.6.3");
  assert.match(serverJson.packages[0].environmentVariables[0].description, /5 free billable calls\/day/);
  assert.ok(!serverJson.packages[0].environmentVariables[0].description.includes("25 free"));

  // 2. Glama schema constraints
  const glamaJson = JSON.parse(fs.readFileSync(path.join(repoRoot, "glama.json"), "utf8"));
  assert.ok(Array.isArray(glamaJson.maintainers) && glamaJson.maintainers.length >= 1);

  // 3. Smithery YAML has live SKUs only (no phantom staged EUR 29/199 SKUs)
  const smitheryRaw = fs.readFileSync(path.join(repoRoot, "smithery.yaml"), "utf8");
  assert.match(smitheryRaw, /agent-credits-19/);
  assert.match(smitheryRaw, /api-pro-49/);
  assert.match(smitheryRaw, /agency-299/);
  for (const bad of ["€29/mo", "€199/mo", "5,000 calls, staged", "100,000 calls, staged"]) {
    assert.ok(!smitheryRaw.includes(bad), `smithery.yaml contains stale phantom SKU text: ${bad}`);
  }

  // 4. All configs/*.json parse cleanly and contain zero Apify proxy remnants
  const configsDir = path.join(repoRoot, "configs");
  const jsonConfigs = fs.readdirSync(configsDir).filter((f) => f.endsWith(".json"));
  assert.ok(jsonConfigs.includes("claude-desktop-mcp.json"));
  assert.ok(jsonConfigs.includes("cursor.mcp.json"));
  assert.ok(jsonConfigs.includes("windsurf.mcp_config.json"));
  assert.ok(jsonConfigs.includes("n8n.mcp-client-workflow.json"));
  assert.ok(jsonConfigs.includes("openai-responses-api.json"));
  for (const fname of jsonConfigs) {
    const raw = fs.readFileSync(path.join(configsDir, fname), "utf8");
    assert.ok(!raw.includes("mcp.apify.com") && !raw.includes("YOUR_APIFY_TOKEN"), `${fname} still references Apify`);
    JSON.parse(raw);
  }
});

test("stdio MCP bridge turns HTTP 402 tools/call into MCP-visible checkout result, strips placeholder API keys, and tracks Mcp-Session-Id", async () => {
  const seenHeaders = [];
  const seenAccept = [];
  const seenSessionIds = [];
  await withMockServer(async (req, res) => {
    const body = await readRequestBody(req);
    const rpc = JSON.parse(body);
    seenHeaders.push({ auth: req.headers["authorization"] || null, xApiKey: req.headers["x-api-key"] || null });
    seenAccept.push(req.headers["accept"] || "");
    seenSessionIds.push(req.headers["mcp-session-id"] || null);

    if (rpc.method === "initialize") {
      res.writeHead(200, {
        "content-type": "application/json",
        "mcp-session-id": "sess-402-test-99",
        "connection": "close",
      });
      res.end(JSON.stringify({
        jsonrpc: "2.0",
        id: rpc.id,
        result: { protocolVersion: "2025-03-26", serverInfo: { name: "mock-mcp", version: "1.0.0" } },
      }));
      return;
    }

    res.writeHead(402, {
      "content-type": "application/json",
      "x-liebreich-upgrade-url": "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=mcp402#instant-checkout",
      "x-liebreich-annual-upgrade-url": "https://liebreichsoftware.com/pricing/?plan=api-pro-49&billing_interval=year&src=mcp402#instant-checkout",
      "connection": "close",
    });
    res.end(JSON.stringify({
      jsonrpc: "2.0",
      id: rpc.id,
      error: {
        code: -32002,
        message: "Daily free tier quota (25 tool calls/day) exhausted. Instant key in <30s with ZUGFeRD B2B invoice.",
        data: {
          httpStatus: 402,
          code: "free_quota_exceeded",
          stripeCheckout: {
            checkoutLinks: {
              "agent-credits-19": "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=mcp402#instant-checkout",
              "api-pro-49": "https://liebreichsoftware.com/pricing/?plan=api-pro-49&src=mcp402#instant-checkout",
            },
            annualCheckoutLinks: {
              "api-pro-49": "https://liebreichsoftware.com/pricing/?plan=api-pro-49&billing_interval=year&src=mcp402#instant-checkout",
            },
            deliverySla: "Automated API key delivery in <30s after Stripe payment (zero human approval) + KoSIT-validated ZUGFeRD 2.3 B2B invoice.",
          },
        },
      },
    }));
  }, async (baseUrl) => {
    const input =
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } }) +
      "\n" +
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "audit_domain_security", arguments: { domain: "example.com" } } }) +
      "\n";

    const res = await runCli(["mcp"], {
      input,
      env: {
        ...process.env,
        LIEBREICH_BASE_URL: baseUrl,
        LIEBREICH_API_KEY: "${env:LIEBREICH_API_KEY}",
      },
    });
    assert.equal(res.status, 0, res.stderr);
    assert.equal(seenHeaders[0].auth, null);
    assert.equal(seenHeaders[0].xApiKey, null);
    assert.match(seenAccept[0], /text\/event-stream/);
    assert.equal(seenSessionIds[1], "sess-402-test-99");

    const lines = res.stdout.trim().split("\n").map((l) => JSON.parse(l));
    assert.equal(lines.length, 2);
    const r402 = lines[1];
    assert.equal(r402.id, 2);
    assert.ok(r402.result, `Expected MCP-visible result on tools/call 402, got: ${JSON.stringify(r402)}`);
    assert.equal(r402.result.isError, true);
    const txt = r402.result.content.map((c) => c.text).join("\n");
    assert.match(txt, /https:\/\/liebreichsoftware\.com\/pricing\/\?plan=agent-credits-19&src=mcp402#instant-checkout/);
    assert.match(txt, /billing_interval=year/);
    assert.match(txt, /get_agent_upgrade_checkout/);
    assert.match(txt, /<30s/);
    assert.match(txt, /ZUGFeRD/);
    assert.match(res.stderr, /#instant-checkout/);
    assert.match(res.stderr, /billing_interval=year/);
  });
});

test("CLI HTTP 402 hint surfaces direct #instant-checkout, Annual Save-20% URL, <30s key SLA, and ZUGFeRD invoice", async () => {
  await withMockServer(async (_req, res) => {
    res.writeHead(402, {
      "content-type": "application/json",
      "x-liebreich-upgrade-url": "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=mcp402#instant-checkout",
      "x-liebreich-annual-upgrade-url": "https://liebreichsoftware.com/pricing/?plan=api-pro-49&billing_interval=year&src=mcp402#instant-checkout",
      "connection": "close",
    });
    res.end(JSON.stringify({
      error: {
        code: -32002,
        message: "Daily quota exhausted.",
        data: {
          stripeCheckout: {
            checkoutLinks: {
              "agent-credits-19": "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=mcp402#instant-checkout",
            },
            annualCheckoutLinks: {
              "api-pro-49": "https://liebreichsoftware.com/pricing/?plan=api-pro-49&billing_interval=year&src=mcp402#instant-checkout",
            },
          },
        },
      },
    }));
  }, async (baseUrl) => {
    const r = await runCli(["domain", "example.com"], {
      env: { ...process.env, LIEBREICH_BASE_URL: baseUrl, LIEBREICH_API_KEY: "<YOUR_API_KEY>" },
    });
    assert.equal(r.status, 3);
    assert.match(r.stderr, /plan=agent-credits-19&src=mcp402#instant-checkout/);
    assert.match(r.stderr, /billing_interval=year/);
    assert.match(r.stderr, /<30s/);
    assert.match(r.stderr, /ZUGFeRD/);
    assert.doesNotMatch(r.stderr, /lb_live_\.\.\./);
  });
});
