# Liebreich EU & DACH B2B Compliance — Remote MCP Server (`v1.1.0`)

Zero-authentication **Streamable HTTP Remote Model Context Protocol (MCP) Server** operated in Germany by **[Liebreich Software](https://liebreichsoftware.com)**.

Connect Claude Code, Claude Desktop, Cursor, Windsurf, or VS Code in 5 seconds — zero API keys, zero local Docker containers, strict SSRF & XXE defenses, zero disk persistence.

```bash
claude mcp add --transport http liebreich https://liebreichsoftware.com/api/v1/mcp
```

Listed in the **Official MCP Registry** as **`com.liebreichsoftware/compliance@1.1.0`**.

## 9 Live Deterministic Compliance Tools

1. **`audit_nis2_supplier`** — 4-layer NIS2 (§ 30 BSIG) & EU DORA supplier KYB dossier (DNS/DMARC/TLS, Imprint, EU VIES, GLEIF LEI + SHA-256 seal).
2. **`audit_bfsg_accessibility`** — 26-rule WCAG 2.2 AA, EN 301 549 & German § 14 BFSG accessibility auditor.
3. **`audit_gdpr_dsgvo_trackers`** — EU GDPR & § 25 TDDDG pre-consent cookie, remote Google Fonts & US-tracker scanner.
4. **`validate_erechnung_xml`** — German/EU XRechnung 3.0 (UBL 2.1 / CII) & ZUGFeRD EN 16931 XML validator (IBAN Mod-97, `BR-CO-15`, zero disk storage).
5. **`verify_eu_vat_lei`** — Official European Commission VIES VAT & GLEIF v1 ISO-17442 LEI verification.
6. **`triage_cve_kev_epss`** — CISA KEV + FIRST EPSS + NIST NVD deterministic patch SLA triage.
7. **`audit_domain_security`** — SPF (10-lookup limit), DMARC, CAA, TLS, HTTP headers, RDAP & 75+ B2B tech fingerprints.
8. **`extract_dach_impressum`** — Structured German/Austrian/Swiss legal notice (§ 5 DDG) CEO, VAT & Handelsregister extractor.
9. **`get_instant_compliance_checkout`** — Live self-serve pricing & instant Stripe Checkout links (€39 Quick-Fix Pack, €39/mo Tender Radar Pro, €49/mo 120-rpm API Pro, €149–€199 sealed full-site/50-vendor audits).

## Related Tools
- **GitHub Action for CI/CD:** [`Liebreich-Software/eu-compliance-action@v1`](https://github.com/Liebreich-Software/eu-compliance-action)
- **Official n8n Community Node:** [`n8n-nodes-liebreich`](https://www.npmjs.com/package/n8n-nodes-liebreich)
- **9 Pay-Per-Event Apify Actors:** [`apify.com/liebreich-software`](https://apify.com/liebreich-software)
