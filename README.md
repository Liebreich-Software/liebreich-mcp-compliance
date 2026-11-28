# Liebreich EU & DACH Compliance MCP Suite

Connect **8 deterministic B2B compliance, KYB, security & public-procurement tools** to **Claude Desktop, Cursor, Windsurf, VS Code Copilot, or any MCP-compatible AI agent** via the hosted Apify MCP endpoint (`https://mcp.apify.com/`).

Built and maintained by [**Liebreich Software**](https://liebreichsoftware.com) (Germany).

## Included MCP Tools (Pay-Per-Event · Zero Charge on Invalid / Blocked Inputs)

| Tool / Actor Slug | Use Case | Official Data Sources | Price |
|---|---|---|---|
| [`liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit`](https://apify.com/liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit) | NIS2 (§ 30 BSIG) & EU DORA 4-layer supplier KYB & cyber risk dossier | DNS/TLS, DACH Imprints, EU VIES, GLEIF v1 | `$0.15 / supplier` |
| [`liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor`](https://apify.com/liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor) | WCAG 2.2 AA, EN 301 549 & German BFSG (§ 14) website auditor + HTML fixes | Live DOM, CSS contrast math, § 14 statement check | `$0.02 / page` |
| [`liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier`](https://apify.com/liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier) | EU VAT (§ 6a UStG) & 20-char ISO 17442 LEI (EU DORA RoI) verification | European Commission VIES REST API & GLEIF v1 | `$0.01 / entity` |
| [`liebreich-software/secpulse-cve-epss-cisa-kev-enricher`](https://apify.com/liebreich-software/secpulse-cve-epss-cisa-kev-enricher) | Vulnerability priority triage into deterministic patch SLA tiers | CISA KEV, FIRST.org EPSS & NIST NVD | `$0.008 / CVE` |
| [`liebreich-software/domaintrust-b2b-security-rdap-mcp`](https://apify.com/liebreich-software/domaintrust-b2b-security-rdap-mcp) | Domain security posture, SPF/DMARC/CAA, TLS, RDAP & 75+ B2B tech signals | Authoritative RDAP, DoH DNS, Live TLS/HTTP | `$0.05 / domain` |
| [`liebreich-software/imprintpulse-dach-impressum-extractor`](https://apify.com/liebreich-software/imprintpulse-dach-impressum-extractor) | German, Austrian & Swiss Impressum (§ 5 DDG / ECG), CEO & Handelsregister | Public corporate legal notice pages | `$0.015 / company` |
| [`liebreich-software/tenderpulse-eu-dach-procurement-ai`](https://apify.com/liebreich-software/tenderpulse-eu-dach-procurement-ai) | Pan-EU & German public procurement search with deterministic K.O. screening | EU TED v3 & Germany oeffentlichevergabe.de (DÖE) | `$0.04 / tender` |
| [`liebreich-software/atspulse-multi-ats-hiring-signals`](https://apify.com/liebreich-software/atspulse-multi-ats-hiring-signals) | Public hiring signals & normalized tech jobs | Greenhouse, Lever, Ashby & SmartRecruiters JSON APIs | `$0.002 / job` |

## 60-Second Claude Desktop / Cursor MCP Setup

Add to `claude_desktop_config.json` or `.cursor/mcp.json` (see [`configs/claude-desktop-mcp.json`](configs/claude-desktop-mcp.json)):

```json
{
  "mcpServers": {
    "liebreich-compliance": {
      "url": "https://mcp.apify.com/?actors=liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit,liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor,liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier,liebreich-software/secpulse-cve-epss-cisa-kev-enricher,liebreich-software/domaintrust-b2b-security-rdap-mcp,liebreich-software/imprintpulse-dach-impressum-extractor,liebreich-software/tenderpulse-eu-dach-procurement-ai,liebreich-software/atspulse-multi-ats-hiring-signals",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

## Try Free Live in Browser (Zero Signup)
- [NIS2 & EU DORA Supplier Check](https://liebreichsoftware.com/tools/nis2-supplier-check/)
- [WCAG 2.2 AA & German BFSG Check](https://liebreichsoftware.com/tools/bfsg-accessibility-check/)
- [EU VIES VAT & GLEIF LEI Verifier](https://liebreichsoftware.com/tools/vat-lei-check/)
- [CISA KEV / EPSS CVE Triage](https://liebreichsoftware.com/tools/cve-triage/)
- [Daily EU & DACH Public Tender Radar](https://liebreichsoftware.com/radar/)

## n8n Integration
Use our official community node repository: [`Liebreich-Software/n8n-nodes-liebreich`](https://github.com/Liebreich-Software/n8n-nodes-liebreich).

## License
MIT © 2026 [Liebreich Software](https://liebreichsoftware.com)
