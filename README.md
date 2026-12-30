# Liebreich Global B2B Enrichment & EU Compliance MCP Server + Zero-Dep CLI (`v1.5.0`)

[![Install MCP Server in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/install-mcp?name=liebreich&config=eyJ1cmwiOiJodHRwczovL2xpZWJyZWljaHNvZnR3YXJlLmNvbS9tY3AifQ==)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_MCP_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=liebreich&config=%7B%22name%22%3A%22liebreich%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fliebreichsoftware.com%2Fmcp%22%7D)
[![Official MCP Registry](https://img.shields.io/badge/MCP_Registry-com.liebreichsoftware%2Fcompliance@1.5.0-16a34a?style=flat-square)](https://liebreichsoftware.com/agents/)
[![npm](https://img.shields.io/npm/v/liebreich-mcp-compliance?style=flat-square&color=cb3837)](https://www.npmjs.com/package/liebreich-mcp-compliance)
[![WCAG 2.2 AA](https://liebreichsoftware.com/api/v1/badge.svg?domain=liebreichsoftware.com&kind=bfsg)](https://liebreichsoftware.com/verify/?domain=liebreichsoftware.com)
[![mcptry](https://mcptry.com/badge/com.liebreichsoftware/compliance)](https://mcptry.com/servers/com.liebreichsoftware/compliance)
[![Glama MCP Server](https://glama.ai/mcp/servers/Liebreich-Software/liebreich-mcp-compliance/badge)](https://glama.ai/mcp/servers/Liebreich-Software/liebreich-mcp-compliance)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-liebreich-software-liebreich-mcp-compliance-95843e7a/badge.svg)](https://www.tensorblock.co/mcp/servers/github-liebreich-software-liebreich-mcp-compliance-95843e7a)


Zero-authentication **Streamable HTTP Remote MCP Server**, **stdio MCP bridge**, **Ed25519 proof verifier**, and **zero-dependency Node.js 18+ CLI** operated in Germany by **[Liebreich Software](https://liebreichsoftware.com)**.

Deterministic public-source B2B enrichment & EU compliance with **15 primary-source tools** (including `audit_cra_enisa_readiness` for EU CRA Art. 14 / ENISA EUVD + CISA KEV + EPSS and `explain_en16931_rule` covering **26 canonical EN 16931 / XRechnung 3.0.2 Auto-Fix rules** & **23 German error-fix guides**) — zero local Docker containers, strict SSRF & XXE protection, **Ed25519 Proof-Carrying Attestations (`/.well-known/jwks.json`)**, zero disk persistence, and **headless AI agent prepaid wallets (€19 one-time · Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG. = 500 Pro calls, never expires)**.

---

## Zero-Egress Local XRechnung 3.0.2 / ZUGFeRD 2.3 Pre-Check CLI (`01.01.2027` Mandate)

Pre-check German B2B & B2G e-invoices **100% locally offline** (<100ms, 0 bytes uploaded, GDPR/GoBD-safe — deterministic local pre-check; full Open-Source KoSIT v1.6.3 validation runs on our German RAM-only server with 0 disk storage):

```bash
npx -y liebreich-mcp-compliance xrechnung-local ./invoice.xml
npx -y liebreich-mcp-compliance xrechnung-local ./zugferd-invoice.pdf --json
```

Catches `XML-XXE-GUARD`, `BR-DE-15` / Leitweg-ID Mod-97, `BR-DE-1`, `BR-DE-2`, `BR-DE-17`, `BR-CO-10`, `BR-CO-15`, and ISO 13616 IBAN Mod-97.
- **1-command control test (red → green first, then own export — local, 0 upload):** Run `cases/06_br_co_10/invalid.xml` (must fail) and `valid.xml` (must pass) from [`xrechnung-3-0-2-erp-acceptance-tests`](https://github.com/Liebreich-Software/xrechnung-3-0-2-erp-acceptance-tests), then test your own anonymized export locally. Still failing? [ERP-E-Rechnungs-Regressionstest (`390 €` Endpreis § 19 UStG)](https://liebreichsoftware.com/de/erp-erechnung-regressionstest/?src=erp-test).
- **Free Zero-Storage KoSIT v1.6.3 Browser Auto-Fix (German Server-RAM · up to 6 MB ZUGFeRD PDF / 2 MB XML · `0` disk storage · `26` canonical EN 16931 Auto-Fix rules) + KoSIT Report (`19 €` final, § 19 UStG):** [liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/)
- **`19 €` Einzelfehler-Diagnose ohne Rechnungs-Upload** *(Endpreis gemäß § 19 UStG, keine USt.-Ausweisung — submit only the error code/snippet, `0` invoice upload)*: [liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung)
- **`390 €` 48h-Fixpaket** *(bis zu 5 anonymisierte Musterdateien, CI-Check, 30 Tage Regression-Check, Stripe oder B2B-Rechnung · Endpreis gemäß § 19 UStG)*: [DE 48h-Fixpaket](https://liebreichsoftware.com/de/e-rechnung-48h-fix/) · [EN Overview](https://liebreichsoftware.com/en/germany-einvoicing-2027-xrechnung-fix/) · [23 German Error-Fix Guides](https://liebreichsoftware.com/tools/de/xrechnung-fehler/) · [GitHub Action (`v1.2.2`)](https://github.com/Liebreich-Software/xrechnung-en16931-action)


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

### Stdio MCP Bridge (for stdio-only MCP clients — zero npm dependencies)
```json
{
  "mcpServers": {
    "liebreich": {
      "command": "npx",
      "args": ["-y", "liebreich-mcp-compliance", "mcp"],
      "env": {
        "LIEBREICH_API_KEY": ""
      }
    }
  }
}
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

# Provision a €19 Prepaid Wallet (500 Pro calls, 120 req/min, never expires) right in your terminal
npx -y liebreich-mcp-compliance wallet
```

Pass `--json` on any command for raw JSON output into `jq` or CI pipelines.

---

## 3. All 15 Live Deterministic MCP Tools (`npm @1.5.0` · `Registry @1.5.0`)

| # | Tool Name | What It Does |
|---|---|---|
| 1 | **`enrich_b2b_company`** | Global B2B company profile, up to 75 web/DNS/TLS tech fingerprints (typical sites return 5–20), mail provider, GLEIF LEI & EU VIES VAT, executives/B2B contacts, plus live open roles & hiring signals across Greenhouse, Lever, Ashby & SmartRecruiters. |
| 2 | **`audit_gdpr_dsgvo_trackers`** | EU GDPR / German DSGVO & § 25 TDDDG pre-consent `Set-Cookie`, remote Google Fonts / Typekit IP leaks, eager US trackers, CMP & legal links. |
| 3 | **`audit_bfsg_accessibility`** | 26-rule WCAG 2.2 AA, EN 301 549 & European Accessibility Act / German § 14 BFSG auditor with contrast math & HTML remediation snippets. |
| 4 | **`validate_erechnung_xml`** | German/EU XRechnung 3.0 (UBL 2.1 / CII) & ZUGFeRD / Factur-X EN 16931 XML validator (BR-DE, IBAN Mod-97, `BR-CO-15`, XXE-safe RAM-only). [Live web UI](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/) |
| 5 | **`audit_nis2_supplier`** | 4-layer NIS2 (§ 30 BSIG) & EU DORA supplier KYB + cyber hygiene dossier with SHA-256 seal. |
| 6 | **`verify_eu_vat_lei`** | Official European Commission VIES VAT (§ 6a UStG) & GLEIF v1 ISO-17442 LEI verification. |
| 7 | **`triage_cve_kev_epss`** | CISA KEV + FIRST EPSS + NIST NVD deterministic patch SLA triage (`FIX_NOW_24H` to `MONITOR`). |
| 8 | **`audit_domain_security`** | SPF (10-lookup limit), DMARC, CAA, TLS certificate, HTTP security headers, RDAP & 75+ tech fingerprints. |
| 9 | **`extract_dach_impressum`** | Structured German/Austrian/Swiss legal notice (§ 5 DDG) CEO, VAT & Handelsregister extractor. |
| 10 | **`get_instant_compliance_checkout`** | Live self-serve pricing catalog & pre-filled Stripe Checkout URLs. |
| 11 | **`start_agent_checkout`** | **Headless Agent Commerce (Step 1/2):** Create a 1-tap Stripe approval link (€19 = 500 Pro calls, zero subscription) + cryptographic `claim_token`. |
| 12 | **`claim_agent_purchase`** | **Headless Agent Commerce (Step 2/2):** Exchange paid `session_id` + `claim_token` for your live `lb_live_...` API key directly in memory (accepted via `X-API-Key`, `X-Liebreich-Api-Key`, or `Authorization: Bearer`). |
| 13 | **`get_agent_upgrade_checkout`** | **Autonomous Upgrade Handshake:** Create an instant Stripe Checkout URL + `claim_token` for `agent-credits-19` (€19 = 500 calls), `api-pro-49` (€49/mo), `radar-pro-39` (€39/mo), or `agency-299` (€299/mo) — all final prices (§ 19 UStG). |
| 14 | **`explain_en16931_rule`** | **Deterministic EN 16931 / XRechnung 3.0.2 Rule Explainer:** Look up any of **26 canonical Auto-Fix rules** (`BR-DE-*`, `BR-CO-*`, `BR-AE-08`, `BR-E-10`, `PEPPOL-EN16931-R008/R010`) with UBL 2.1 + CII before/after XML snippets and direct links to our **23 German error-fix guides** (read-only, zero storage). |
| 15 | **`audit_cra_enisa_readiness`** | **EU CRA Art. 14 / ENISA EUVD Readiness Check:** Cross-check public CVE IDs (`<= 250`) and zero-egress hygiene booleans against ENISA EUVD, CISA KEV & FIRST EPSS (`< 32 KiB` body limit, optional anonymized `repoHash`/`X-Liebreich-Repo-Hash`, Ed25519 signed, honest `enisaSrpSubmissionApiAvailable: false` — ENISA SRP requires manual EU Login + MFA). |

### Instant `LIEBREICH_API_KEY` Quickstart (`120 req/min`, Unmasked Fixes)
```bash
# 1. Start 1-tap Stripe checkout (€19 one-time = 500 Pro calls, never expires, § 19 UStG)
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
| **Free Public Tier** (Zero signup) | `8 req/min` | Full scores + first 2 fixes + preview contacts/roles | **€0** |
| **Prepaid Agent & Dev Wallet** (`agent-credits-19`) | **`120 req/min`** | **Full unmasked contacts, roles & HTML fixes** · `500` Pro calls (`€0.038/call`) · **never expires** | **€19 one-time** ([1-Click Buy](https://liebreichsoftware.com/pricing/?plan=agent-credits-19)) |
| **Unlimited Monthly API Pro** (`api-pro-49`) | **`120 req/min`** | **Full unmasked contacts, roles & HTML fixes** · unlimited monthly calls | **€49 / month** ([1-Click Buy](https://liebreichsoftware.com/pricing/?plan=api-pro-49)) |

Machine-readable discovery manifests:
- **OpenAPI 3.1:** <https://liebreichsoftware.com/openapi.json>
- **Public Ed25519 JWKS:** <https://liebreichsoftware.com/.well-known/jwks.json>
- **Interactive Proof Verifier:** <https://liebreichsoftware.com/verify/>
- **Google A2A Agent Card:** <https://liebreichsoftware.com/.well-known/agent.json>
- **x402 Payment Discovery:** <https://liebreichsoftware.com/.well-known/x402>
- **OAuth Protected Resource (RFC 9728):** <https://liebreichsoftware.com/.well-known/oauth-protected-resource>
- **Agent Commerce Hub:** <https://liebreichsoftware.com/agents/>

## Production CI Gate & 2027 E-Invoicing Resources

- **Zero-Storage CI Regression Gate (`<= 16 KB` metadata, `0` XML uploads):** [E-Rechnung Release Gate (`99 €` / `199 €` / month, final price, § 19 UStG)](https://liebreichsoftware.com/de/e-rechnung-release-gate/)
- **Free Online Web Validator (German Server-RAM · up to 6 MB ZUGFeRD PDF / 2 MB XML · Zero Disk Storage) & KoSIT Validation Report:** [XRechnung & ZUGFeRD EN 16931 Validator (`19 €` final price, § 19 UStG)](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/) · [19 € Single-Error Diagnosis (0 upload, § 19 UStG)](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung)
- **Rejected 2027 ERP Exports (`390 €` 48h-Fixpaket · bis zu 5 anonymisierte Musterdateien, CI-Check, 30 Tage Regression-Check, Stripe oder B2B-Rechnung · § 19 UStG):** [DE 48h-Fixpaket](https://liebreichsoftware.com/de/e-rechnung-48h-fix/) · [EN Overview](https://liebreichsoftware.com/en/germany-einvoicing-2027-xrechnung-fix/) · [23 German Error-Fix Guides](https://liebreichsoftware.com/tools/de/xrechnung-fehler/)
- **ERP Integrators & System Houses:** [Liebreich ERP Partner Program](https://liebreichsoftware.com/partner/#erp-partner)

## Related Liebreich Open-Source & Cloud Repositories
- **Official Python SDK & AI Agent Tools (`OpenAI / Anthropic / LangChain / CrewAI`):** [`Liebreich-Software/liebreich-python`](https://github.com/Liebreich-Software/liebreich-python)
- **GitHub Action CI/CD Gate (with Ed25519 Artifacts):** [`Liebreich-Software/eu-compliance-action@v1`](https://github.com/Liebreich-Software/eu-compliance-action)
- **Open Corporate & Banking Compliance Benchmarks (190 Institutions, CC-BY-4.0):** [`Liebreich-Software/german-corporate-compliance-benchmarks`](https://github.com/Liebreich-Software/german-corporate-compliance-benchmarks)
- **Official n8n Community Node:** [`n8n-nodes-liebreich`](https://www.npmjs.com/package/n8n-nodes-liebreich)
- **11 Pay-Per-Event Apify Actors:** [`apify.com/liebreich-software`](https://apify.com/liebreich-software)
- **Atlassian `Runs on Atlassian` Connect-EOS `31.01.2027` Suite (`19/19` Live Zero-Egress Forge Apps, Free 1–10u):** [Connect-EOS `31.01.2027` Migration Hub](https://liebreichsoftware.com/atlassian-connect-eos-migration/) · [20% DACH Solution Partner Hub](https://liebreichsoftware.com/de/partner/atlassian/) · [Zero-Egress Trust Center](https://liebreichsoftware.com/trust/) · [DORA Resilience Copilot](https://marketplace.atlassian.com/apps/1070319970/dora-resilience-copilot-dora-clocks-nis2-risk-for-jira) · [AIActVault](https://marketplace.atlassian.com/apps/3301040444/aiactvault-eu-ai-act-register-art-27-fria-confluence) · [ZeroLeak DLP (Jira)](https://marketplace.atlassian.com/apps/462330006/zeroleak-dlp-gdpr-secret-scanner-for-jira) · [All 19 Forge Apps](https://liebreichsoftware.com/apps/)
- **8 Live Offline JetBrains Marketplace IDE Plugins (`v2027.2+`) (Zero Egress):** [XRechnung Lite (FREE · #37588)](https://plugins.jetbrains.com/plugin/37588-xrechnung-3-0--zugferd-validator-lite) · [XRechnung Pro (#37131)](https://plugins.jetbrains.com/plugin/37131-xrechnung-3-0--zugferd-en-16931-live-validator) · [ZeroLeak Lite (#37739)](https://plugins.jetbrains.com/plugin/37739-zeroleak-secret--pii-guard-lite) · [ZeroLeak Pro (#37129)](https://plugins.jetbrains.com/plugin/37129-zeroleak-secret--pii-guard) · [BFSG Lite (#37740)](https://plugins.jetbrains.com/plugin/37740-bfsg--wcag-2-2-aa-guard-lite) · [BFSG Pro (#37130)](https://plugins.jetbrains.com/plugin/37130-bfsg--wcag-2-2-aa-live-guard) · [NIS2 & DORA Guard (#37721)](https://plugins.jetbrains.com/plugin/37721-nis2--dora-live-compliance-guard) · [dbt Studio (#37929)](https://plugins.jetbrains.com/plugin/37929-dbt-studio)
- **German `01.01.2027` E-Invoice Tools & KoSIT Validator Report:** [Free Online Validator (up to 6 MB PDF / 2 MB XML) + 19 € KoSIT Report (§ 19 UStG, RAM-Only)](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/) · [19 € No-Invoice Error Diagnosis (0 upload, § 19 UStG)](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung) · [100% Browser-Offline Pre-Check](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-validator/) · [48h-Fixpaket (bis zu 5 Dateien · 390 € final, § 19 UStG)](https://liebreichsoftware.com/de/e-rechnung-48h-fix/) · [23 Error Guides](https://liebreichsoftware.com/tools/de/xrechnung-fehler/)
