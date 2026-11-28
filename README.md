# Liebreich EU & DACH Compliance MCP Suite

Connect **deterministic EU & DACH B2B compliance, cybersecurity, KYB, accessibility (WCAG 2.2 AA / German BFSG), EU VIES VAT/LEI & public-procurement tools** to **Claude Code, Claude Desktop, Cursor, Windsurf, VS Code Copilot, or any MCP-compatible AI agent**.

Built and maintained by [**Liebreich Software**](https://liebreichsoftware.com) (Germany).

---

## Option 1 — Instant Free Public Remote MCP Server (Zero Auth · Streamable HTTP)

Connect directly to **`https://liebreichsoftware.com/api/v1/mcp`** with **no API key and no signup** (exposes 6 read-only SSRF-hardened live compliance engines):

### Claude Code (1-line install)
```bash
claude mcp add --transport http liebreich https://liebreichsoftware.com/api/v1/mcp
```

### Cursor / VS Code / Windsurf (`mcp.json`)
```json
{
  "mcpServers": {
    "liebreich-compliance": {
      "url": "https://liebreichsoftware.com/api/v1/mcp"
    }
  }
}
```

### Free Remote MCP Tools (`https://liebreichsoftware.com/api/v1/mcp`)

| MCP Tool Name | What It Does | Official Data Sources |
|---|---|---|
| `audit_nis2_supplier` | 4-layer EU NIS2 (§ 30 BSIG) & EU DORA supplier risk dossier (`APPROVE`/`REVIEW`/`REJECT` + SHA-256) | DNS/SPF/DMARC/TLS, DACH Imprint, EU VIES, GLEIF v1 |
| `audit_bfsg_accessibility` | 26-rule WCAG 2.2 AA, EN 301 549 & German BFSG (§ 14) audit + HTML fixes | Live DOM, CSS contrast math, § 14 statement check |
| `verify_eu_vat_lei` | Official EU VAT (§ 6a UStG) & 20-char ISO 17442 LEI (EU DORA RoI) verification | European Commission VIES REST API & GLEIF v1 |
| `triage_cve_kev_epss` | Deterministic CVE patch SLA tier (`FIX_NOW_24H` to `MONITOR`) | CISA KEV, FIRST.org EPSS & NIST NVD |
| `audit_domain_security` | Domain security posture, RDAP, SPF/DMARC/CAA, TLS & 75+ B2B tech signals | Authoritative RDAP, DNS, Live TLS/HTTP |
| `extract_dach_impressum` | German, Austrian & Swiss Impressum (§ 5 DDG / ECG), CEO & Handelsregister | Public corporate legal notice pages |

---

## Option 2 — Batch & High-Volume Scale via Hosted Apify MCP (All 8 Actors)

For batch supplier lists, multi-page BFSG crawls, EU TED/DÖE tender monitoring, and ATS hiring signals, connect via `https://mcp.apify.com/` (pay-per-event · zero charge on invalid or blocked inputs):

| Tool / Actor Slug | Use Case | Official Data Sources | Price |
|---|---|---|---|
| [`liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit`](https://apify.com/liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit) | Batch NIS2 (§ 30 BSIG) & EU DORA 4-layer supplier KYB dossiers | DNS/TLS, DACH Imprints, EU VIES, GLEIF v1 | `$0.15 / supplier` |
| [`liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor`](https://apify.com/liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor) | Multi-page WCAG 2.2 AA, EN 301 549 & German BFSG (§ 14) crawler | Live DOM, CSS contrast math, § 14 statement check | `$0.02 / page` |
| [`liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier`](https://apify.com/liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier) | Batch EU VAT (§ 6a UStG) & 20-char ISO 17442 LEI verification | European Commission VIES REST API & GLEIF v1 | `$0.01 / entity` |
| [`liebreich-software/secpulse-cve-epss-cisa-kev-enricher`](https://apify.com/liebreich-software/secpulse-cve-epss-cisa-kev-enricher) | Batch scanner CVE triage into deterministic patch SLA tiers | CISA KEV, FIRST.org EPSS & NIST NVD | `$0.008 / CVE` |
| [`liebreich-software/domaintrust-b2b-security-rdap-mcp`](https://apify.com/liebreich-software/domaintrust-b2b-security-rdap-mcp) | Batch domain security posture, SPF/DMARC/CAA, TLS, RDAP & tech stack | Authoritative RDAP, DoH DNS, Live TLS/HTTP | `$0.05 / domain` |
| [`liebreich-software/imprintpulse-dach-impressum-extractor`](https://apify.com/liebreich-software/imprintpulse-dach-impressum-extractor) | Batch DACH Impressum (§ 5 DDG / ECG), CEO & Handelsregister | Public corporate legal notice pages | `$0.015 / company` |
| [`liebreich-software/tenderpulse-eu-dach-procurement-ai`](https://apify.com/liebreich-software/tenderpulse-eu-dach-procurement-ai) | Pan-EU & German public procurement search with deterministic K.O. screening | EU TED v3 & Germany oeffentlichevergabe.de (DÖE) | `$0.04 / tender` |
| [`liebreich-software/atspulse-multi-ats-hiring-signals`](https://apify.com/liebreich-software/atspulse-multi-ats-hiring-signals) | Public hiring signals & normalized tech jobs | Greenhouse, Lever, Ashby & SmartRecruiters JSON APIs | `$0.002 / job` |

```json
{
  "mcpServers": {
    "liebreich-apify-batch": {
      "url": "https://mcp.apify.com/?actors=liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit,liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor,liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier,liebreich-software/secpulse-cve-epss-cisa-kev-enricher,liebreich-software/domaintrust-b2b-security-rdap-mcp,liebreich-software/imprintpulse-dach-impressum-extractor,liebreich-software/tenderpulse-eu-dach-procurement-ai,liebreich-software/atspulse-multi-ats-hiring-signals",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

## Try Free Live in Browser (Zero Signup)
- [NIS2 & EU DORA Supplier Check](https://liebreichsoftware.com/tools/nis2-supplier-check/) ([Deutsch](https://liebreichsoftware.com/tools/de/nis2-lieferanten-check/))
- [WCAG 2.2 AA & German BFSG Check](https://liebreichsoftware.com/tools/bfsg-accessibility-check/) ([Deutsch](https://liebreichsoftware.com/tools/de/bfsg-check/))
- [EU VIES VAT & GLEIF LEI Verifier](https://liebreichsoftware.com/tools/vat-lei-check/) ([Deutsch](https://liebreichsoftware.com/tools/de/ust-idnr-lei-pruefung/))
- [CISA KEV / EPSS CVE Triage](https://liebreichsoftware.com/tools/cve-triage/)
- [Daily EU & DACH Public Tender Radar](https://liebreichsoftware.com/radar/)

## n8n Integration (Live on npm)
Install **`n8n-nodes-liebreich`** directly in n8n Community Nodes:
- npm: [`https://www.npmjs.com/package/n8n-nodes-liebreich`](https://www.npmjs.com/package/n8n-nodes-liebreich)
- GitHub: [`Liebreich-Software/n8n-nodes-liebreich`](https://github.com/Liebreich-Software/n8n-nodes-liebreich)

## License
MIT © 2026 [Liebreich Software](https://liebreichsoftware.com)
