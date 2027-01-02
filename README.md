# Liebreich Global B2B Enrichment & EU Compliance MCP Server + Zero-Dep CLI (`v1.6.3`)

[![Install MCP Server in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/install-mcp?name=liebreich&config=eyJ1cmwiOiJodHRwczovL2xpZWJyZWljaHNvZnR3YXJlLmNvbS9tY3AifQ==)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_MCP_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=liebreich&config=%7B%22name%22%3A%22liebreich%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fliebreichsoftware.com%2Fmcp%22%7D)
[![CI](https://github.com/Liebreich-Software/liebreich-mcp-compliance/actions/workflows/ci.yml/badge.svg)](https://github.com/Liebreich-Software/liebreich-mcp-compliance/actions/workflows/ci.yml)
[![Official MCP Registry](https://img.shields.io/badge/MCP_Registry-com.liebreichsoftware%2Fcompliance@1.6.2-16a34a?style=flat-square)](https://registry.modelcontextprotocol.io/v0/servers?search=liebreich)
[![npm](https://img.shields.io/npm/v/liebreich-mcp-compliance?style=flat-square&color=cb3837)](https://www.npmjs.com/package/liebreich-mcp-compliance)
[![PyPI](https://img.shields.io/pypi/v/liebreich?style=flat-square&color=3776AB)](https://pypi.org/project/liebreich/)
[![WCAG 2.2 AA](https://liebreichsoftware.com/api/v1/badge.svg?domain=liebreichsoftware.com&kind=bfsg)](https://liebreichsoftware.com/verify/?domain=liebreichsoftware.com)
[![mcptry](https://mcptry.com/badge/com.liebreichsoftware/compliance)](https://mcptry.com/servers/com.liebreichsoftware/compliance)
[![Glama MCP Server](https://glama.ai/mcp/servers/Liebreich-Software/liebreich-mcp-compliance/badge)](https://glama.ai/mcp/servers/Liebreich-Software/liebreich-mcp-compliance)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-liebreich-software-liebreich-mcp-compliance-95843e7a/badge.svg)](https://www.tensorblock.co/mcp/servers/github-liebreich-software-liebreich-mcp-compliance-95843e7a)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/liebreich-software/liebreich-mcp-compliance)


Zero-authentication **Streamable HTTP Remote MCP Server**, **stdio MCP bridge**, **Ed25519 proof verifier**, and **zero-dependency Node.js 18+ CLI** operated in Germany by **[Liebreich Software](https://liebreichsoftware.com)**.

Deterministic public-source B2B enrichment & EU compliance with **15 primary-source tools** (including `audit_cra_enisa_readiness` for EU CRA Art. 14 / ENISA EUVD + CISA KEV + EPSS and `explain_en16931_rule` covering **26 canonical EN 16931 / XRechnung 3.0.2 Auto-Fix rules** & **243 German error-fix guides**) — zero local Docker containers, strict SSRF & XXE protection, **Ed25519 Proof-Carrying Attestations (`/.well-known/jwks.json`)**, zero disk persistence, and **headless AI agent prepaid wallets (€19 one-time · Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG. = 2,000 Pro calls, never expires)**.

---

> **Enterprise Procurement & Security Review:** [1-Page Zero-Egress Security & GDPR AVV (PDF, 97 KB)](https://liebreichsoftware.com/assets/docs/liebreich-zero-egress-security-avv-2027.pdf) · [2-Page CAIQ-Lite v4.0.3 (PDF, 125 KB)](https://liebreichsoftware.com/assets/docs/liebreich-enterprise-caiq-lite-2027.pdf) · [CycloneDX 1.5 SBOM Index (JSON)](https://liebreichsoftware.com/assets/docs/liebreich-sbom-index-2027.json) · [15s XRechnung KoSIT Demo (MP4)](https://liebreichsoftware.com/assets/demos/demo_01_xrechnung_kosit_pdf.mp4) · [15s ZeroCI Demo (MP4)](https://liebreichsoftware.com/assets/demos/demo_02_zeroci_offline_scanner.mp4) · [SECURITY.md](SECURITY.md)

![XRechnung & ZUGFeRD 15s Live KoSIT Validator Walkthrough](https://liebreichsoftware.com/assets/demos/demo_01_xrechnung_kosit_pdf.webp)

## Zero-Egress Local XRechnung 3.0.2 / ZUGFeRD 2.3 Pre-Check CLI (`01.01.2027` Mandate)

Pre-check German B2B & B2G e-invoices **100% locally offline** (<100ms, 0 bytes uploaded, GDPR/GoBD-safe — deterministic local pre-check; full Open-Source KoSIT v1.6.3 validation runs on our German RAM-only server with 0 disk storage):

```bash
# Node.js (zero install, 0 npm dependencies)
npx -y liebreich-mcp-compliance xrechnung-local ./invoice.xml
npx -y liebreich-mcp-compliance xrechnung-local ./zugferd-invoice.pdf --json

# Python (uvx zero install — PyPI liebreich 1.3.3, 0 mandatory deps)
uvx liebreich xrechnung ./invoice.xml

# Homebrew (macOS / Linux)
brew install liebreich-software/tap/liebreich-mcp-compliance
```

Catches `XML-XXE-GUARD`, `BR-DE-15` / Leitweg-ID Mod-97, `BR-DE-1`, `BR-DE-2`, `BR-DE-17`, `BR-CO-10`, `BR-CO-15`, and ISO 13616 IBAN Mod-97.
- **1-command control test (red → green first, then own export — local, 0 upload):** Run `cases/06_br_co_10/invalid.xml` (must fail) and `valid.xml` (must pass) from [`xrechnung-3-0-2-erp-acceptance-tests`](https://github.com/Liebreich-Software/xrechnung-3-0-2-erp-acceptance-tests), then test your own anonymized export locally. Still failing? [ERP-E-Rechnungs-Regressionstest (`390 €` Endpreis § 19 UStG)](https://liebreichsoftware.com/de/erp-erechnung-regressionstest/?src=erp-test).
- **Free Zero-Storage KoSIT v1.6.3 Browser Auto-Fix (German Server-RAM · up to 6 MB ZUGFeRD PDF / 2 MB XML · `0` disk storage · `26` canonical EN 16931 Auto-Fix rules) + KoSIT Report (`19 €` final, § 19 UStG):** [liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?lang=en](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?lang=en)
- **`19 €` Einzelfehler-Diagnose ohne Rechnungs-Upload** *(Endpreis gemäß § 19 UStG, keine USt.-Ausweisung — submit only the error code/snippet, `0` invoice upload)*: [liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung)
- **Air-Gapped Self-Host Docker Kit (`€490/yr` Single · `€1,490/yr` Agency, Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.):** [Liebreich-Software/liebreich-selfhost-kit](https://github.com/Liebreich-Software/liebreich-selfhost-kit) (KoSIT v1.6.3 + Shopify ScriptTag Rescue, `internal: true`, RAM-only).
- **Empirical KoSIT v1.6.3 Benchmark Study ([DE](https://liebreichsoftware.com/studien/kosit-xrechnung-2027-validator-benchmark/) · [EN](https://liebreichsoftware.com/studien/kosit-xrechnung-2027-validator-benchmark/?lang=en)):** **7/7** `XPTY0004` vectors break Saxon with HTTP 422 while marking the crashed Schematron step `valid="true"`, plus **6** practical blindspots returning HTTP 200 `<rep:accept/>` (KoSIT v1.6.3 / XRechnung Schematron 2.6.0, `validator#214` & `#148`).
- **`390 €` 48h-Fixpaket** *(bis zu 5 anonymisierte Musterdateien, CI-Check, 30 Tage Regression-Check, Stripe oder B2B-Rechnung · Endpreis gemäß § 19 UStG)*: [DE 48h-Fixpaket](https://liebreichsoftware.com/de/e-rechnung-48h-fix/) · [EN Overview](https://liebreichsoftware.com/en/germany-einvoicing-2027-xrechnung-fix/) · [Error-Fix Guides](https://liebreichsoftware.com/tools/de/xrechnung-fehler/) · [GitHub Action (`v1.2.6`)](https://github.com/Liebreich-Software/xrechnung-en16931-action) · [25er-Batch Auto-Repair (`19 €` / `49 €/Mo` Kanzlei Flat)](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#batch25-root)


## 1. Connect in 5 Seconds (Zero Auth to Start)

### Claude Code / Streamable HTTP MCP
```bash
claude mcp add --transport http liebreich https://liebreichsoftware.com/mcp
```

### Cursor / Windsurf / Claude Desktop (Remote HTTP JSON)
```json
{
  "mcpServers": {
    "liebreich": {
      "type": "http",
      "url": "https://liebreichsoftware.com/mcp"
    }
  }
}
```

### Stdio MCP Bridge (Node `npx` or Python `uvx` — zero dependencies)
```json
{
  "mcpServers": {
    "liebreich": {
      "command": "npx",
      "args": ["-y", "liebreich-mcp-compliance", "mcp"]
    }
  }
}
```
Or via Python (`PyPI liebreich 1.3.3`, zero mandatory deps) or Homebrew:
```bash
uvx liebreich mcp                                            # Python stdio MCP bridge
brew install liebreich-software/tap/liebreich-mcp-compliance # macOS / Linux CLI & bridge
```

---

## 2. Instant Terminal CLI (Zero Install, Node 18+)

```bash
# Global B2B Company, Tech-Stack, Contacts & Live ATS Hiring-Intent Enricher
npx -y liebreich-mcp-compliance enrich stripe.com

# 4-Pillar 360° EU Website Legal & Security Audit (GDPR + WCAG/BFSG + Imprint + Cyber)
npx -y liebreich-mcp-compliance audit https://example.com

# 4-Layer NIS2 (§ 30 BSIG) & EU DORA Supplier KYB Dossier
npx -y liebreich-mcp-compliance nis2 deutsche-boerse.com

# EU CRA Art. 14 / ENISA EUVD + CISA KEV + EPSS Readiness Check (< 32 KiB, Ed25519 signed)
npx -y liebreich-mcp-compliance cra CVE-2024-3400 --sbom --lockfile --cvd --repo-hash deadbeef01234567

# Validate local XRechnung 3.0 / ZUGFeRD (EN 16931) XML or PDF strictly in RAM
npx -y liebreich-mcp-compliance erechnung ./invoice.xml

# Cryptographically verify any signed Liebreich JSON report (online OR offline via node:crypto + JWKS)
npx -y liebreich-mcp-compliance audit https://example.com --json > report.json
npx -y liebreich-mcp-compliance verify ./report.json --offline

# Provision a €19 Prepaid Wallet (2,000 Pro calls, 120 req/min, never expires) right in your terminal
npx -y liebreich-mcp-compliance wallet
```

Pass `--json` on any command for raw JSON output into `jq` or CI pipelines.

---

## 3. All 15 Live Deterministic MCP Tools (`npm @1.6.3` · `PyPI @1.3.3` · `Official MCP Registry @1.6.2`)

| # | Tool Name | What It Does |
|---|---|---|
| 1 | **`enrich_b2b_company`** | Global B2B company profile, up to 75 web/DNS/TLS tech fingerprints (typical sites return 5–20), mail provider, GLEIF LEI & EU VIES VAT, executives/B2B contacts, plus live open roles & hiring signals across Greenhouse, Lever, Ashby & SmartRecruiters. |
| 2 | **`audit_gdpr_dsgvo_trackers`** | EU GDPR / German DSGVO & § 25 TDDDG pre-consent `Set-Cookie`, remote Google Fonts / Typekit IP leaks, eager US trackers, CMP & legal links. |
| 3 | **`audit_bfsg_accessibility`** | 26-rule WCAG 2.2 AA, EN 301 549 & European Accessibility Act / German § 14 BFSG auditor with contrast math & HTML remediation snippets. |
| 4 | **`validate_erechnung_xml`** | German/EU XRechnung 3.0 (UBL 2.1 / CII) & ZUGFeRD / Factur-X EN 16931 XML validator (BR-DE, IBAN Mod-97, `BR-CO-15`, XXE-safe RAM-only). [Live web UI](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?lang=en) |
| 5 | **`audit_nis2_supplier`** | 4-layer NIS2 (§ 30 BSIG) & EU DORA supplier KYB + cyber hygiene dossier with SHA-256 seal. |
| 6 | **`verify_eu_vat_lei`** | Official European Commission VIES VAT (§ 6a UStG) & GLEIF v1 ISO-17442 LEI verification. |
| 7 | **`triage_cve_kev_epss`** | CISA KEV + FIRST EPSS + NIST NVD deterministic patch SLA triage (`FIX_NOW_24H` to `MONITOR`). |
| 8 | **`audit_domain_security`** | SPF (10-lookup limit), DMARC, CAA, TLS certificate, HTTP security headers, RDAP & 75+ tech fingerprints. |
| 9 | **`extract_dach_impressum`** | Structured German/Austrian/Swiss legal notice (§ 5 DDG) CEO, VAT & Handelsregister extractor. |
| 10 | **`get_instant_compliance_checkout`** | Live self-serve pricing catalog & pre-filled Stripe Checkout URLs. |
| 11 | **`start_agent_checkout`** | **Headless Agent Commerce (Step 1/2):** Create a 1-tap Stripe approval link (€19 = 2,000 Pro calls, zero subscription) + cryptographic `claim_token`. |
| 12 | **`claim_agent_purchase`** | **Headless Agent Commerce (Step 2/2):** Exchange paid `session_id` + `claim_token` for your live `lb_live_...` API key directly in memory (accepted via `X-API-Key`, `X-Liebreich-Api-Key`, or `Authorization: Bearer`). |
| 13 | **`get_agent_upgrade_checkout`** | **Autonomous Upgrade Handshake:** Create an instant Stripe Checkout URL + `claim_token` for `agent-credits-19` (€19 = 2,000 calls), `api-pro-49` (€49/mo), `radar-pro-39` (€39/mo), or `agency-299` (€299/mo) — all final prices (§ 19 UStG). |
| 14 | **`explain_en16931_rule`** | **Deterministic EN 16931 / XRechnung 3.0.2 Rule Explainer:** Look up any of **26 canonical Auto-Fix rules** (`BR-DE-*`, `BR-CO-*`, `BR-AE-08`, `BR-E-10`, `PEPPOL-EN16931-R008/R010`) with UBL 2.1 + CII before/after XML snippets and direct links to our **243 German error-fix guides** (read-only, zero storage). |
| 15 | **`audit_cra_enisa_readiness`** | **EU CRA Art. 14 / ENISA EUVD Readiness Check:** Cross-check public CVE IDs (`<= 250`) and zero-egress hygiene booleans against ENISA EUVD, CISA KEV & FIRST EPSS (`< 32 KiB` body limit, optional anonymized `repoHash`/`X-Liebreich-Repo-Hash`, Ed25519 signed, honest `enisaSrpSubmissionApiAvailable: false` — ENISA SRP requires manual EU Login + MFA). |

### Instant `LIEBREICH_API_KEY` Quickstart (`120 req/min`, Unmasked Fixes)
```bash
# 1. Start 1-tap Stripe checkout (€19 one-time = 2,000 Pro calls, never expires, § 19 UStG)
npx -y liebreich-mcp-compliance wallet agent-credits-19
# 2. Claim your live key into your shell & activate immediately (accepted via X-API-Key & Bearer)
npx -y liebreich-mcp-compliance claim cs_live_... clm_...
export LIEBREICH_API_KEY="lb_live_..."
npx -y liebreich-mcp-compliance erechnung-check ./invoice.xml
```

---

## 4. Free Tier vs. €19 Prepaid Agent Wallet vs. €49/mo API Pro

| Tier | Rate Limit | Contacts, Roles & HTML Fixes | Final Price (Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.) |
|---|---:|---|---|
| **Free Public Tier** (Zero signup, `5` billable MCP calls/day) | `8 req/min` | Full scores + first 2 fixes + preview contacts/roles | **€0** |
| **Prepaid Agent & Dev Wallet** (`agent-credits-19`) | **`120 req/min`** | **Full unmasked contacts, roles & HTML fixes** · `2,000` Pro calls (`€0.0095/call`) · **never expires** | **€19 one-time** ([1-Click Buy](https://liebreichsoftware.com/pricing/?plan=agent-credits-19#instant-checkout)) |
| **API Pro Monthly** (`api-pro-49`) | **`120 req/min`** | **Full unmasked contacts, roles & HTML fixes** · `25,000` calls/mo + Ed25519 proofs | **€49 / month** ([1-Click Buy](https://liebreichsoftware.com/pricing/?plan=api-pro-49#instant-checkout) · [Quote PDF](https://liebreichsoftware.com/api/v1/checkout/quote-pdf?product_id=api-pro-49&lang=en)) |
| **API Pro Annual · Save 20%** (`api-pro-49`) | **`120 req/min`** | Same as API Pro + KoSIT v1.6.3 hosted proofs · Net-14 Quote PDF available | **€470.40 / year** ([1-Click Buy](https://liebreichsoftware.com/pricing/?plan=api-pro-49&billing_interval=year#instant-checkout)) |

Machine-readable discovery manifests:
- **OpenAPI 3.1:** <https://liebreichsoftware.com/openapi.json>
- **Public Ed25519 JWKS:** <https://liebreichsoftware.com/.well-known/jwks.json>
- **Interactive Proof Verifier:** <https://liebreichsoftware.com/verify/>
- **Google A2A Agent Card:** <https://liebreichsoftware.com/.well-known/agent.json>
- **x402 Payment Discovery:** <https://liebreichsoftware.com/.well-known/x402>
- **OAuth Protected Resource (RFC 9728):** <https://liebreichsoftware.com/.well-known/oauth-protected-resource>
- **Agent Commerce Hub:** <https://liebreichsoftware.com/agents/>

## Production Self-Serve Suites, 2027 E-Invoicing & Open-Source Rails

- **25-Invoice ZIP Batch KoSIT Auto-Repair & Kanzlei Flat (`19 €` one-time / `49 €/mo`, final price § 19 UStG):** [25er-Batch Auto-Repair + Ed25519 GoBD Pack](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#batch25-root) · [Free Online KoSIT v1.6.3 Validator (RAM-Only)](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?lang=en) · [19 € Upload-Free Single-Error Diagnosis](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung)
- **Kreditoren-Gate Inbound AP Firewall (`79 €/mo` GmbH / `249 €/mo` Kanzlei up to 50 tenants, § 19 UStG):** [Kreditoren-Gate (KoSIT v1.6.3 + DATEV EXTF CSV + IBAN-Change Fraud Alerts)](https://liebreichsoftware.com/de/kreditoren-gate/)
- **§ 38 BSIG (NIS2) & EU AI Act Art. 4 Executive Training (`199 €` / `490 €` 15 seats / `1,490 €` MSP Reseller, § 19 UStG):** [Executive Training & Ed25519 QR Certificates](https://liebreichsoftware.com/de/nis2-geschaeftsleiter-schulung-nachweis/)
- **AI-Cleanview Europa (Audited DE MaStR + UK NESO + Sentinel-2 Grid/BESS Datasets · `€490` / `€1,490` / `€490/mo`, § 19 UStG):** [AI-Cleanview Europa](https://liebreichsoftware.com/cleanview/) · [Open BESS Queue Benchmark (`v1.0.0`)](https://github.com/Liebreich-Software/eu-bess-grid-queue-benchmark-2026)
- **EU Battery Passport Generator (Reg. (EU) 2023/1542 · `2027-02-18` · 100% Client-Side Browser QR):** [EU Battery Passport Generator](https://liebreichsoftware.com/tools/eu-battery-passport-generator/) · [Open JSON Schema (`v1.0.0`)](https://github.com/Liebreich-Software/eu-battery-passport-2027-schema)
- **Shopify Multi-Location Transfer & Stocky Exit Suite:** [Zero-Login Transfer Planner (`119 €` Pass)](https://liebreichsoftware.com/tools/shopify-transfer-planner/) · [BFSG & DMARC Guard](https://liebreichsoftware.com/shopify-bfsg/) · [Transfer-Before-Reorder OS](https://liebreichsoftware.com/shopify-transfer-os/)
- **Zero-Storage CI Regression Gate (`<= 16 KB` metadata, `0` XML uploads):** [E-Rechnung Release Gate (`99 €` / `199 €` / month, § 19 UStG)](https://liebreichsoftware.com/de/e-rechnung-release-gate/) · [48h ERP Export Fix (`390 €` § 19 UStG)](https://liebreichsoftware.com/de/e-rechnung-48h-fix/) · [Partner Program](https://liebreichsoftware.com/partners/)

## Related Liebreich Open-Source, IDE & Cloud Ecosystems
- **Documentation Hub & CISO Trust Evidence:** [Unified Docs Hub](https://liebreichsoftware.com/docs/) · [CSA CAIQ-Lite v4.0.3 (124 Controls)](https://liebreichsoftware.com/trust/caiq-lite.html) · [Trust Center](https://liebreichsoftware.com/trust/) · [Press & Benchmarks](https://liebreichsoftware.com/presse/)
- **Official Python SDK & AI Agent Tools (`OpenAI / Anthropic / LangChain / CrewAI`):** [`Liebreich-Software/liebreich-python`](https://github.com/Liebreich-Software/liebreich-python)
- **VS Code, WooCommerce & GitHub Actions (`v1.0.0+` Live Releases):** [LocalREST (`.vsix`)](https://liebreichsoftware.com/apps/localrest/) · [SBOM & EU CRA Guard (`.vsix`)](https://liebreichsoftware.com/apps/sbom-cra-guard/) · [CRA Vault Action (`@v1`)](https://liebreichsoftware.com/apps/cra-vault-github/) · [WooCommerce XRechnung (`v1.0.1 .zip`)](https://liebreichsoftware.com/de/woocommerce-xrechnung-plugin/) · [`kosit-erechnung-2027-benchmark`](https://github.com/Liebreich-Software/kosit-erechnung-2027-benchmark) · [`atlassian-connect-eos-2027-audit-cli@v1`](https://github.com/Liebreich-Software/atlassian-connect-eos-2027-audit-cli) · [`eu-compliance-action@v2`](https://github.com/Liebreich-Software/eu-compliance-action)
- **Atlassian `Runs on Atlassian` Connect-EOS `31.01.2027` Suite (`19` Live Forge Apps · `19/19` Free 1–10u · `18/19` Approved Privacy & Security SAQ, 1 pending: ZeroLeak Jira):** [All 19 Forge Apps](https://liebreichsoftware.com/apps/) · [A4 CISO Approval Sheet](https://liebreichsoftware.com/de/atlassian-freigabe/) · [CSA CAIQ-Lite v4.0.3](https://liebreichsoftware.com/trust/caiq-lite.html) · [Zero-Egress Trust Center](https://liebreichsoftware.com/trust/)
- **8 Live Offline JetBrains Marketplace IDE Plugins + 4 Staged Java 25 RCs (Zero Egress):** [All JetBrains Plugins](https://liebreichsoftware.com/apps/jetbrains/) · [JetBrains Quickstart Docs](https://liebreichsoftware.com/docs/jetbrains/) · [dbt Studio (#37929 · `v2027.1.1`)](https://liebreichsoftware.com/docs/jetbrains/dbt-studio/) · [NIS2 & DORA Guard (#37721)](https://liebreichsoftware.com/docs/jetbrains/nis2/first-scan/) · [ZeroLeak Pro (#37129) / Lite (#37739)](https://liebreichsoftware.com/docs/jetbrains/zeroleak/first-scan/) · [XRechnung Pro (#37131) / Lite (#37588)](https://liebreichsoftware.com/docs/jetbrains/xrechnung/first-validation/) · [BFSG Pro (#37130) / Lite (#37740)](https://liebreichsoftware.com/docs/jetbrains/bfsg/first-audit/)
- **Official n8n Community Node & Apify:** [`n8n-nodes-liebreich`](https://www.npmjs.com/package/n8n-nodes-liebreich) · [`apify.com/liebreich-software`](https://apify.com/liebreich-software)
