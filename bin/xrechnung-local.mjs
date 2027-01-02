#!/usr/bin/env node
/**
 * 100% Zero-Egress Local EN 16931 / XRechnung 3.0.2 / ZUGFeRD 2.3 PDF+XML Validator
 * Pure Node.js 18+ stdlib (zero npm dependencies, zero network calls, GDPR/GoBD-safe).
 */

import fs from "node:fs";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

export const XRECHNUNG_3_0_SPEC_ID = "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0";
export const ALLOWED_TYPE_CODES = new Set(["326", "380", "381", "384", "389", "875", "876", "877"]);
export const SEPA_PAYMENT_CODES = new Set(["30", "58", "59"]);
export const RULE_DOCS_URL = "https://liebreichsoftware.com/tools/de/xrechnung-fehler/";
export const KOSIT_REPORT_URL = "https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#kosit-bridge-title";
export const DIAGNOSE_URL = "https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung";
export const FIX_PACK_URL = "https://liebreichsoftware.com/de/e-rechnung-48h-fix/";
export const BENCHMARK_STUDY_URL = "https://liebreichsoftware.com/studien/kosit-xrechnung-2027-validator-benchmark/";
export const PREPAID_19_URL = "https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=xrechnung-local#instant-checkout";
export const PRO_49_URL = "https://liebreichsoftware.com/pricing/?plan=api-pro-49&src=xrechnung-local#instant-checkout";
export const BATCH25_URL = "https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?paket=erechnung-batch25-19#batch25-root";
export function buildHostedMeta(engine = "local-preflight-zero-egress") {
  const isLocal = engine === "local-preflight-zero-egress";
  return {
    engine,
    hostedCertification: {
      engine: "KoSIT v1.6.3 + Ed25519 Signed GoBD Audit Proof (German RAM-only, 0 disk storage)",
      noteEn: isLocal
        ? "Local pre-check omits full KoSIT v1.6.3 Schematron & Ed25519 GoBD audit proof. Hosted API: €19 / 2,000 calls or €49/mo Pro (final, § 19 UStG)."
        : "Need Batch-25 GoBD audit proof, 2,000 Pro calls (€19), or €49/mo API Pro (final, § 19 UStG)?",
      noteDe: isLocal
        ? "Lokale Vorprüfung ohne KoSIT-v1.6.3-Schematron & Ed25519-GoBD-Nachweis. Hosted-API: 19 € / 2.000 Calls oder 49 €/Mo Pro (Endpreis, § 19 UStG)."
        : "25er-Batch-GoBD-Nachweis, 2.000 Pro-Calls (19 €) oder 49 €/Mo API Pro (Endpreis, § 19 UStG).",
      prepaidUrl: PREPAID_19_URL,
      proUrl: PRO_49_URL,
      batch25Url: BATCH25_URL,
      benchmarkStudyUrl: BENCHMARK_STUDY_URL,
      benchmarkStudyEnUrl: `${BENCHMARK_STUDY_URL}?lang=en`,
      quoteCli: "liebreich quote api-pro-49 --year --out quote.pdf",
    },
  };
}
export const RULE_DOC_URLS = Object.freeze({
  "BR-CO-10": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-11": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-12": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-13": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-14": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-15": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-15/",
  "BR-CO-16": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-S-08": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-s-08/",
  "BR-S-09": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-17": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-17/",
  "BR-DE-1": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-1-zahlungsbedingungen/",
  "BR-DE-01": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-1-zahlungsbedingungen/",
  "BR-DE-18": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-1-zahlungsbedingungen/",
  "IBAN-MOD97": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-1-zahlungsbedingungen/",
  "BR-DE-2": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-2-verkaeufer-kontakt/",
  "BR-DE-02": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-2-verkaeufer-kontakt/",
  "BR-DE-5": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-2-verkaeufer-kontakt/",
  "BR-DE-6": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-2-verkaeufer-kontakt/",
  "BR-DE-7": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-2-verkaeufer-kontakt/",
  "BR-DE-15": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-15-leitweg-id/",
  "BR-DE-15-CHECKSUM": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-15-leitweg-id/",
  "BR-DE-21": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-21/",
  "NO_SCENARIO_MATCHED": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-de-21/",
  "PEPPOL-EN16931-R008": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/peppol-en16931-r008/",
  "R008": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/peppol-en16931-r008/",
  "ZUGFERD-NO-XML": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/zugferd-pdfa3-fehler/",
  "ZUGFERD-PDF-NO-XML": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/zugferd-pdfa3-fehler/",
  "ZUGFERD-XML-MISSING": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/zugferd-pdfa3-fehler/",
  "PDF/A-3": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/zugferd-pdfa3-fehler/",
  "DATEV": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/datev-lexware-sevdesk-abgelehnt/",
  "LEXWARE": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/datev-lexware-sevdesk-abgelehnt/",
  "SEVDESK": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/datev-lexware-sevdesk-abgelehnt/",
  "PFLICHT-2027": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/pflicht-2027-800000-euro-check/",
});
export const FIX_PACK_HINT = "Rejected e-invoice? €19 Batch-25 GoBD ZIP / KoSIT v1.6.3 Report -> https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?paket=erechnung-batch25-19#batch25-root | Hosted API (€19 / 2,000 calls or €49/mo Pro, Ed25519 proof): https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=cli#instant-checkout | €390 48h export fix (final, § 19 UStG) -> https://liebreichsoftware.com/de/e-rechnung-48h-fix/ | Study: https://liebreichsoftware.com/studien/kosit-xrechnung-2027-validator-benchmark/ | No card? Run: liebreich quote api-pro-49 --year --out quote.pdf";
export const PASS_AUDITOR_HINT = "Local pre-check passed (0 bytes uploaded). Need hosted KoSIT v1.6.3 + Ed25519-signed GoBD audit proof? EN/DE: €19 / 2,000 calls or €49/mo Pro (final, § 19 UStG) -> https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#kosit-pro-panel | API: https://liebreichsoftware.com/pricing/?plan=agent-credits-19&src=cli#instant-checkout | No card? liebreich quote api-pro-49 --year --out quote.pdf (LIEBREICH_NO_HINTS=1 to silence)";
export const XPTY0004_RULE_ID = "XPTY0004_SILENT_CRASH_GUARD";

function countDirectChildBlocks(xml, localTag) {
  return getBlocks(xml, localTag).length;
}

function scanXpty0004SilentCrash(rawXml, isUbl, rootLocal, add) {
  if (isUbl) {
    const supParty = getBlocks(getBlocks(rawXml, "AccountingSupplierParty")[0] || "", "Party")[0] || "";
    const supLe = getBlocks(supParty, "PartyLegalEntity");
    if (supLe.length > 1) {
      add(
        XPTY0004_RULE_ID,
        "ERROR",
        "BT-27",
        "KoSIT v1.6.3 XPTY0004 silent-crash risk (BR-06 / BT-27)",
        `Seller cac:PartyLegalEntity appears ${supLe.length}x (EN 16931 max: 1) — crashes raw KoSIT v1.6.3 with HTTP 422 / false valid="true" step.`,
        "Keep exactly one <cac:PartyLegalEntity> (BT-27) under AccountingSupplierParty/Party."
      );
    }
    const cusParty = getBlocks(getBlocks(rawXml, "AccountingCustomerParty")[0] || "", "Party")[0] || "";
    const cusLe = getBlocks(cusParty, "PartyLegalEntity");
    if (cusLe.length > 1) {
      add(
        XPTY0004_RULE_ID,
        "ERROR",
        "BT-44",
        "KoSIT v1.6.3 XPTY0004 silent-crash risk (BR-07 / BT-44)",
        `Buyer cac:PartyLegalEntity appears ${cusLe.length}x (EN 16931 max: 1) — aborts KoSIT Schematron validation.`,
        "Keep exactly one <cac:PartyLegalEntity> (BT-44) under AccountingCustomerParty/Party."
      );
    }
    const lineTag = rootLocal === "CreditNote" ? "CreditNoteLine" : "InvoiceLine";
    const headerOnly = stripElementBlocks(rawXml, lineTag);
    const hdrPeriods = countDirectChildBlocks(headerOnly, "InvoicePeriod");
    if (hdrPeriods > 1) {
      add(
        XPTY0004_RULE_ID,
        "ERROR",
        "BT-73/BT-74",
        "KoSIT v1.6.3 XPTY0004 silent-crash risk (PEPPOL-EN16931-R110/R111)",
        `Document-level cac:InvoicePeriod appears ${hdrPeriods}x (EN 16931 max: 1) — crashes xs:date() in KoSIT XRechnung 2.6.0.`,
        "Keep at most one document-level <cac:InvoicePeriod> (BG-14) or move line periods into InvoiceLine (BG-26)."
      );
    }
    for (const lb of getBlocks(rawXml, lineTag)) {
      const item = getBlocks(lb, "Item")[0] || "";
      for (const prop of getBlocks(item, "AdditionalItemProperty")) {
        const vals = countDirectChildBlocks(prop, "Value");
        if (vals > 1) {
          add(
            XPTY0004_RULE_ID,
            "ERROR",
            "BT-161",
            "KoSIT v1.6.3 XPTY0004 silent-crash risk (BR-DE-CVD-05)",
            `cbc:Value inside AdditionalItemProperty appears ${vals}x (max: 1) — aborts KoSIT v1.6.3.`,
            "Emit one <cbc:Value> per <cac:AdditionalItemProperty> (BG-32)."
          );
        }
      }
    }
    return;
  }

  // UN/CEFACT CII
  for (const lb of getBlocks(rawXml, "IncludedSupplyChainTradeLineItem")) {
    const agr = getBlocks(lb, "SpecifiedLineTradeAgreement")[0] || "";
    const gross = getBlocks(agr, "GrossPriceProductTradePrice")[0] || "";
    if (gross) {
      const gCharges = countDirectChildBlocks(gross, "ChargeAmount");
      if (gCharges > 1) {
        add(XPTY0004_RULE_ID, "ERROR", "BT-148", "KoSIT v1.6.3 XPTY0004 silent-crash risk (PEPPOL-EN16931-R046)", `GrossPriceProductTradePrice/ram:ChargeAmount appears ${gCharges}x (max: 1).`, "Keep at most one <ram:ChargeAmount> (BT-148) in GrossPriceProductTradePrice.");
      }
      const allows = countDirectChildBlocks(gross, "AppliedTradeAllowanceCharge");
      if (allows > 1) {
        add(XPTY0004_RULE_ID, "ERROR", "BT-147", "KoSIT v1.6.3 XPTY0004 silent-crash risk (PEPPOL-EN16931-R046)", `GrossPriceProductTradePrice/ram:AppliedTradeAllowanceCharge appears ${allows}x (max: 1).`, "Consolidate multiple price discounts (BT-147, 0..1) into one ActualAmount or move to BG-27.");
      }
    }
    const net = getBlocks(agr, "NetPriceProductTradePrice")[0] || "";
    if (net) {
      const nCharges = countDirectChildBlocks(net, "ChargeAmount");
      if (nCharges > 1) {
        add(XPTY0004_RULE_ID, "ERROR", "BT-146", "KoSIT v1.6.3 XPTY0004 silent-crash risk (PEPPOL-EN16931-R046/R120)", `NetPriceProductTradePrice/ram:ChargeAmount appears ${nCharges}x (max: 1).`, "Keep exactly one <ram:ChargeAmount> (BT-146) in NetPriceProductTradePrice.");
      }
    }
    const lSet = getBlocks(lb, "SpecifiedLineTradeSettlement")[0] || "";
    const lSum = getBlocks(lSet, "SpecifiedTradeSettlementLineMonetarySummation")[0] || "";
    if (lSum) {
      const lTotals = countDirectChildBlocks(lSum, "LineTotalAmount");
      if (lTotals > 1) {
        add(XPTY0004_RULE_ID, "ERROR", "BT-131", "KoSIT v1.6.3 XPTY0004 silent-crash risk (PEPPOL-EN16931-R120)", `LineTotalAmount appears ${lTotals}x in line summation (max: 1).`, "Keep exactly one <ram:LineTotalAmount> (BT-131) per line.");
      }
    }
    const prod = getBlocks(lb, "SpecifiedTradeProduct")[0] || "";
    for (const ch of getBlocks(prod, "ApplicableProductCharacteristic")) {
      const vals = countDirectChildBlocks(ch, "Value");
      if (vals > 1) {
        add(XPTY0004_RULE_ID, "ERROR", "BT-161", "KoSIT v1.6.3 XPTY0004 silent-crash risk (BR-DE-CVD-05)", `ram:Value inside ApplicableProductCharacteristic appears ${vals}x (max: 1).`, "Emit one <ram:Value> (BT-161) per ApplicableProductCharacteristic block.");
      }
    }
  }
}

export function resolveRuleDocUrl(ruleId, context = "") {
  const code = String(ruleId || "").trim().toUpperCase();
  const ctx = `${code} ${String(context || "").trim().toUpperCase()}`;
  if (Object.prototype.hasOwnProperty.call(RULE_DOC_URLS, code)) {
    return RULE_DOC_URLS[code];
  }
  if (code.startsWith("BR-DE-15") || ctx.includes("LEITWEG")) {
    return RULE_DOC_URLS["BR-DE-15"];
  }
  if (code.startsWith("BR-DE-21") || ctx.includes("NOSCENARIOMATCHED") || ctx.includes("NO SCENARIO MATCHED") || ctx.includes("CUSTOMIZATIONID")) {
    return RULE_DOC_URLS["BR-DE-21"];
  }
  if (code.includes("R008") || ctx.includes("EMPTY ELEMENT") || ctx.includes("LEERES XML")) {
    return RULE_DOC_URLS["PEPPOL-EN16931-R008"];
  }
  if (code.startsWith("BR-DE-23")) {
    return RULE_DOC_URLS["BR-DE-1"];
  }
  if (ctx.includes("ZUGFERD") || ctx.includes("FACTUR-X") || ctx.includes("FACTURX") || ctx.includes("PDF/A-3") || ctx.includes("PDFA3")) {
    return RULE_DOC_URLS["PDF/A-3"];
  }
  if (ctx.includes("DATEV") || ctx.includes("LEXWARE") || ctx.includes("SEVDESK")) {
    return RULE_DOC_URLS.DATEV;
  }
  if (ctx.includes("PFLICHT-2027") || ctx.includes("800000")) {
    return RULE_DOC_URLS["PFLICHT-2027"];
  }
  return RULE_DOCS_URL;
}

export function validateIban(raw) {
  const clean = String(raw || "").replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(clean)) return false;
  const rearranged = clean.slice(4) + clean.slice(0, 4);
  let digits = "";
  for (const ch of rearranged) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) digits += String(code - 55);
    else digits += ch;
  }
  let rem = 0;
  for (let i = 0; i < digits.length; i += 1) {
    rem = (rem * 10 + (digits.charCodeAt(i) - 48)) % 97;
  }
  return rem === 1;
}

export function validateLeitwegId(raw) {
  const val = String(raw || "").trim();
  const m = /^(\d{2,12})(?:-([A-Za-z0-9]{1,30}))?-(\d{2})$/.exec(val);
  if (!m) return { looksLikeLeitweg: false, valid: true, expected: "", provided: "" };
  const baseRaw = m[1] + (m[2] || "");
  let numeric = "";
  for (const ch of baseRaw.toUpperCase()) {
    const code = ch.charCodeAt(0);
    if (code >= 48 && code <= 57) numeric += ch;
    else if (code >= 65 && code <= 90) numeric += String(code - 55);
  }
  const full = numeric + "00";
  let rem = 0;
  for (let i = 0; i < full.length; i += 1) {
    rem = (rem * 10 + (full.charCodeAt(i) - 48)) % 97;
  }
  const expected = String(98 - rem).padStart(2, "0");
  return { looksLikeLeitweg: true, valid: expected === m[3], expected, provided: m[3] };
}

export function extractXmlFromPdfBuffer(buf) {
  const isInvoiceXml = (candidate) =>
    candidate.includes("CrossIndustryInvoice") ||
    candidate.includes(":Invoice") ||
    candidate.includes("<Invoice") ||
    candidate.includes("CreditNote");

  // 1. Direct uncompressed XML check
  const latin1 = buf.toString("latin1");
  const directMatch = /<\?xml[\s\S]{50,2000000}?(?:CrossIndustryInvoice|Invoice|CreditNote)\s*>/i.exec(latin1);
  if (directMatch && isInvoiceXml(directMatch[0])) {
    return Buffer.from(directMatch[0], "utf8");
  }

  // 2. Scan PDF stream...endstream blocks and attempt FlateDecode inflate
  let pos = 0;
  while (pos < buf.length) {
    const sIdx = buf.indexOf("stream", pos, "latin1");
    if (sIdx === -1) break;
    let start = sIdx + 6;
    if (buf[start] === 0x0d && buf[start + 1] === 0x0a) start += 2;
    else if (buf[start] === 0x0a || buf[start] === 0x0d) start += 1;
    const eIdx = buf.indexOf("endstream", start, "latin1");
    if (eIdx === -1) break;
    let end = eIdx;
    while (end > start && (buf[end - 1] === 0x0a || buf[end - 1] === 0x0d)) end -= 1;
    const slice = buf.subarray(start, end);
    for (const inflate of [zlib.inflateSync, zlib.inflateRawSync]) {
      try {
        const out = inflate(slice);
        const text = out.toString("utf8");
        if (text.includes("<") && isInvoiceXml(text)) {
          return out;
        }
      } catch {
        // Not a FlateDecode XML stream
      }
    }
    pos = eIdx + 9;
  }
  return null;
}

function stripComments(xml) {
  return xml.replace(/<!--[\s\S]*?-->/g, "");
}

function getBlocks(xml, localTag) {
  const re = new RegExp(`<(?:[A-Za-z0-9_.-]+:)?${localTag}\\b[^>]*>([\\s\\S]*?)</(?:[A-Za-z0-9_.-]+:)?${localTag}>`, "g");
  const out = [];
  let m;
  while ((m = re.exec(xml)) !== null) out.push(m[1]);
  return out;
}

function getFirstText(xml, localTag) {
  const blocks = getBlocks(xml, localTag);
  if (!blocks.length) return "";
  return blocks[0].replace(/<[^>]+>/g, "").trim();
}

export const REPRODUCER_URLS = Object.freeze({
  "BR-CO-10": "https://liebreichsoftware.com/downloads/BR-CO-10-reproducer.zip",
  "BR-S-08": "https://liebreichsoftware.com/downloads/BR-S-08-reproducer.zip",
});

export function buildDiagnoseUrl(ruleId) {
  const code = encodeURIComponent(String(ruleId || "BR-CO-10").trim().toUpperCase());
  return `https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/?code=${code}&src=erp-ticket#diagnose-ohne-rechnung`;
}

function getErpStructureHint(ruleId) {
  const code = String(ruleId || "").trim().toUpperCase();
  if (code === "BR-CO-10") {
    return {
      expected: "BT-106 = Summe(BT-131) exakt auf den Cent (keine 0,01-€-Toleranz). Dokument-Rabatte sauber als BG-20 / BT-107 ausweisen (BT-109 = BT-106 - BT-107 + BT-108) oder als negative Menge mit positivem Einzelpreis (BR-27-konform).",
      actual: "Gemeldete Kopfsumme BT-106 weicht von der rechnerischen Summe der Positions-Nettobeträge (BT-131) ab (typisch bei Rabatt-/Rundungsdifferenzen zwischen Positionen und Kopfwert).",
      bt: "BT-106 / BT-131 / BG-20",
    };
  }
  if (code === "BR-S-08") {
    return {
      expected: "Je Steuersatz BT-119 (Kategorie 'S') gilt: BT-116 = Summe(BT-131) + Summe(BG-21 Zuschläge) - Summe(BG-20 Nachlässe). Anschließend BT-117 = kaufmännisch gerundet(BT-116 * BT-119 / 100) gemäß BR-CO-17 / BR-S-09.",
      actual: "Gemeldete Steuerbemessungsgrundlage BT-116 (BG-23) weicht von der berechneten Netto-Steuerbasis ab (häufig werden BG-20-Dokumentnachlässe oder BG-21-Zuschläge in BT-116 nicht berücksichtigt).",
      bt: "BT-116 / BG-20 / BG-21 / BG-23",
    };
  }
  if (code === "BR-CO-17" || code === "BR-S-09") {
    return {
      expected: "Je USt.-Aufschlüsselung (BG-23) gilt: BT-117 = kaufmännisch gerundet(BT-116 * BT-119 / 100) auf zwei Nachkommastellen (HALF_UP oder HALF_EVEN).",
      actual: "Gemeldeter Kategorie-Steuerbetrag BT-117 weicht vom erwarteten Wert aus Bemessungsgrundlage BT-116 und Steuersatz BT-119 ab (oft Folgefehler nach BR-S-08).",
      bt: "BT-117 / BT-116 / BT-119",
    };
  }
  return {
    expected: `Regel ${code} muss gemäß EN 16931 / XRechnung 3.0.2 exakt erfüllt sein (Details im verlinkten Leitfaden).`,
    actual: `Lokale Prüfung hat einen Verstoß gegen ${code} festgestellt (ohne Ausgabe von Kundenbeträgen, Belegnummern oder Dateipfaden).`,
    bt: "EN 16931",
  };
}

/**
 * Zero-PII, zero-path, zero-customer-amount German ERP support acceptance template.
 * Intentionally omits file paths, invoice IDs, party names, IBANs, VAT IDs, and monetary values.
 */
export function buildErpTicketTemplate(results) {
  const arr = Array.isArray(results) ? results : [results];
  const ruleOrder = [];
  const seen = new Set();
  const priority = ["BR-CO-10", "BR-S-08", "BR-CO-17", "BR-S-09"];
  for (const p of priority) {
    if (arr.some((r) => (r.findings || []).some((f) => f.severity === "ERROR" && String(f.rule_id || "").toUpperCase() === p))) {
      seen.add(p);
      ruleOrder.push(p);
    }
  }
  for (const r of arr) {
    for (const f of r.findings || []) {
      if (f.severity !== "ERROR") continue;
      const code = String(f.rule_id || "").trim().toUpperCase();
      if (code && !seen.has(code)) {
        seen.add(code);
        ruleOrder.push(code);
      }
    }
  }
  if (!ruleOrder.length) {
    return [
      "Keine blockierenden EN-16931-/XRechnung-Fehler gefunden — kein ERP-Abnahmeticket erforderlich.",
      "(Zero-PII-Ausgabe: keine Dateipfade, keine Kundendaten, keine Beträge.)",
    ].join("\n");
  }
  const primary = ruleOrder[0];
  const lines = [
    `Betreff: ERP-Abnahmeticket — ${ruleOrder.join(" / ")} im XRechnung-/ZUGFeRD-Export (EN 16931)`,
    "",
    "Guten Tag,",
    "",
    `bei der lokalen Zero-Egress-Prüfung unseres E-Rechnungsexports wurden folgende Regelverstöße festgestellt: ${ruleOrder.join(", ")}.`,
    "Dieses Ticket enthält bewusst keine Originalrechnung, keine Dateipfade, keine Beleg-/Kundendaten und keine Kundenbeträge (Zero-PII).",
    "",
    "Betroffene Regeln (Soll- vs. Ist-Struktur):",
  ];
  for (const code of ruleOrder) {
    const h = getErpStructureHint(code);
    lines.push(
      "",
      `[${code}] (${h.bt})`,
      `  Soll-Struktur : ${h.expected}`,
      `  Ist-Struktur  : ${h.actual}`,
      `  Leitfaden     : ${resolveRuleDocUrl(code)}`,
    );
    if (Object.prototype.hasOwnProperty.call(REPRODUCER_URLS, code)) {
      lines.push(`  Reproduzierer : ${REPRODUCER_URLS[code]}`);
    }
  }
  lines.push(
    "",
    "Abnahmekriterium für den ERP-Fix:",
    "- Alle betroffenen Regeln müssen je Regelcode exakt bestanden werden (0 Cent Toleranz bei BT-106/BT-109/BT-112/BT-115; exakte BG-23-Basis für BR-S-08).",
    "- Synthetischen Reproduzierer (falls oben verlinkt) als Regressionstest in die Export-Abnahme aufnehmen.",
    "",
    `Optional (ohne Rechnungs-Upload, 19 € Endpreis § 19 UStG, keine USt.-Ausweisung): ${buildDiagnoseUrl(primary)}`,
  );
  return lines.join("\n");
}

/** Exact arbitrary-precision scaled decimal parser (zero IEEE-754 float drift). */
function parseDecimalScaled(raw) {
  const s = String(raw || "").trim().replace(",", ".");
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return null;
  const neg = m[1] === "-";
  const frac = m[3] || "";
  const val = BigInt(m[2] + frac);
  return { val: neg && val !== 0n ? -val : val, scale: frac.length };
}

function addDecimals(a, b) {
  if (a.scale === b.scale) return { val: a.val + b.val, scale: a.scale };
  if (a.scale > b.scale) return { val: a.val + b.val * (10n ** BigInt(a.scale - b.scale)), scale: a.scale };
  return { val: a.val * (10n ** BigInt(b.scale - a.scale)) + b.val, scale: b.scale };
}

function subDecimals(a, b) {
  return addDecimals(a, { val: -b.val, scale: b.scale });
}

function mulDecimals(a, b) {
  return { val: a.val * b.val, scale: a.scale + b.scale };
}

function decEq(a, b) {
  const diff = subDecimals(a, b);
  return diff.val === 0n;
}

function roundToCentsModes(d) {
  if (d.scale <= 2) {
    const c = d.val * (10n ** BigInt(2 - d.scale));
    return { halfUp: c, halfEven: c };
  }
  const factor = 10n ** BigInt(d.scale - 2);
  const neg = d.val < 0n;
  const absVal = neg ? -d.val : d.val;
  const q = absVal / factor;
  const r = absVal % factor;
  const twiceR = r * 2n;
  let hu = q;
  let he = q;
  if (twiceR > factor) {
    hu = q + 1n;
    he = q + 1n;
  } else if (twiceR === factor) {
    hu = q + 1n;
    he = q % 2n === 1n ? q + 1n : q;
  }
  return { halfUp: neg ? -hu : hu, halfEven: neg ? -he : he };
}

function normRateKey(raw) {
  const d = parseDecimalScaled(raw);
  if (!d) return null;
  const modes = roundToCentsModes(d);
  return String(modes.halfUp);
}

function formatCentsBigInt(cents) {
  const neg = cents < 0n;
  const abs = neg ? -cents : cents;
  return `${neg ? "-" : ""}${abs / 100n}.${(abs % 100n).toString().padStart(2, "0")}`;
}

function parseCentsExact(raw) {
  const d = parseDecimalScaled(raw);
  if (!d) return null;
  return roundToCentsModes(d).halfUp;
}

function stripElementBlocks(xml, localTag) {
  const re = new RegExp(`<(?:[A-Za-z0-9_.-]+:)?${localTag}\\b[^>]*>[\\s\\S]*?</(?:[A-Za-z0-9_.-]+:)?${localTag}>`, "g");
  return xml.replace(re, "");
}

const ZERO_DEC = { val: 0n, scale: 2 };

export function validateXmlBuffer(buf, { fileLabel = "invoice.xml", profile = "auto" } = {}) {
  const findings = [];
  const add = (rule_id, severity, bt, title, message, remediation) => {
    findings.push({
      rule_id,
      severity,
      bt,
      title,
      message,
      remediation,
      doc_url: resolveRuleDocUrl(rule_id, `${bt} ${title} ${message}`),
    });
  };

  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(buf.toString("latin1"))) {
    add(
      "XML-XXE-GUARD",
      "ERROR",
      "Security",
      "Forbidden XML DOCTYPE / ENTITY declaration",
      "XML contains <!DOCTYPE> or <!ENTITY> which is forbidden in EN 16931 / XRechnung processing.",
      "Remove all DTD/DOCTYPE/ENTITY declarations from your invoice XML generator."
    );
    return finalize(fileLabel, "UNSAFE XML", profile, findings);
  }

  const rawXml = stripComments(buf.toString("utf8"));
  const rootMatch = /<(?:[A-Za-z0-9_.-]+:)?(Invoice|CreditNote|CrossIndustryInvoice)\b/.exec(rawXml);
  if (!rootMatch) {
    add(
      "XML-SYNTAX-ROOT",
      "ERROR",
      "Syntax",
      "Unrecognized EN 16931 root element",
      "Expected UBL 2.1 <Invoice>/<CreditNote> or UN/CEFACT CII <CrossIndustryInvoice>.",
      "Export a valid UBL 2.1 or UN/CEFACT CII EN 16931 XML invoice."
    );
    return finalize(fileLabel, "UNKNOWN", profile, findings);
  }

  const rootLocal = rootMatch[1];
  const isUbl = rootLocal === "Invoice" || rootLocal === "CreditNote";
  const syntax = isUbl ? "UBL 2.1" : "UN/CEFACT CII";

  let specId = "";
  let invId = "";
  let issueDate = "";
  let typeCode = "";
  let currency = "";
  let buyerRef = "";
  let sellerName = "";
  let sellerVat = "";
  let sellerCountry = "";
  let sellerContactName = "";
  let sellerContactPhone = "";
  let sellerContactEmail = "";
  let buyerName = "";
  let buyerCountry = "";
  let paymentCode = "";
  let iban = "";
  let lineExtTotal = null;
  let allowanceTotal = 0n;
  let chargeTotal = 0n;
  let taxExclTotal = null;
  let taxTotalAmt = null;
  let taxInclTotal = null;
  let prepaidAmt = 0n;
  let roundingAmt = 0n;
  let payableAmt = null;
  const lineSums = [];
  const lineVatItems = [];
  const docAllowanceCharges = [];
  const taxSubtotals = [];

  if (isUbl) {
    specId = getFirstText(rawXml, "CustomizationID");
    invId = getFirstText(rawXml, "ID");
    issueDate = getFirstText(rawXml, "IssueDate");
    typeCode = getFirstText(rawXml, rootLocal === "CreditNote" ? "CreditNoteTypeCode" : "InvoiceTypeCode");
    currency = getFirstText(rawXml, "DocumentCurrencyCode");
    buyerRef = getFirstText(rawXml, "BuyerReference");

    const supBlock = getBlocks(rawXml, "AccountingSupplierParty")[0] || "";
    sellerName = getFirstText(supBlock, "RegistrationName") || getFirstText(supBlock, "Name");
    sellerVat = getFirstText(supBlock, "CompanyID");
    sellerCountry = getFirstText(supBlock, "IdentificationCode");
    const contactBlock = getBlocks(supBlock, "Contact")[0] || "";
    sellerContactName = getFirstText(contactBlock, "Name");
    sellerContactPhone = getFirstText(contactBlock, "Telephone");
    sellerContactEmail = getFirstText(contactBlock, "ElectronicMail");

    const cusBlock = getBlocks(rawXml, "AccountingCustomerParty")[0] || "";
    buyerName = getFirstText(cusBlock, "RegistrationName") || getFirstText(cusBlock, "Name");
    buyerCountry = getFirstText(cusBlock, "IdentificationCode");

    const pmBlock = getBlocks(rawXml, "PaymentMeans")[0] || "";
    paymentCode = getFirstText(pmBlock, "PaymentMeansCode");
    const acctBlock = getBlocks(pmBlock, "PayeeFinancialAccount")[0] || "";
    iban = getFirstText(acctBlock, "ID");

    const headerXml = stripElementBlocks(stripElementBlocks(rawXml, "InvoiceLine"), "CreditNoteLine");
    for (const acBlock of getBlocks(headerXml, "AllowanceCharge")) {
      const indRaw = getFirstText(acBlock, "ChargeIndicator").toLowerCase();
      if (indRaw !== "true" && indRaw !== "1" && indRaw !== "false" && indRaw !== "0") continue;
      const isCharge = indRaw === "true" || indRaw === "1";
      const tcBlock = getBlocks(acBlock, "TaxCategory")[0] || "";
      const acCat = getFirstText(tcBlock, "ID").toUpperCase();
      const acRateKey = normRateKey(getFirstText(tcBlock, "Percent"));
      const acAmt = parseDecimalScaled(getFirstText(acBlock, "Amount"));
      docAllowanceCharges.push({ isCharge, cat: acCat, rateKey: acRateKey, amt: acAmt });
    }

    const taxTotBlocks = getBlocks(headerXml, "TaxTotal");
    const taxTotBlock = taxTotBlocks[0] || "";
    taxTotalAmt = parseCentsExact(getFirstText(taxTotBlock, "TaxAmount"));
    for (const tt of taxTotBlocks) {
      for (const sub of getBlocks(tt, "TaxSubtotal")) {
        const tcBlock = getBlocks(sub, "TaxCategory")[0] || "";
        const stCat = getFirstText(tcBlock, "ID").toUpperCase();
        const stRateDec = parseDecimalScaled(getFirstText(tcBlock, "Percent"));
        const stRateKey = stRateDec ? String(roundToCentsModes(stRateDec).halfUp) : null;
        const stTaxable = parseDecimalScaled(getFirstText(sub, "TaxableAmount"));
        const stTax = parseDecimalScaled(getFirstText(sub, "TaxAmount"));
        taxSubtotals.push({ cat: stCat, rateDec: stRateDec, rateKey: stRateKey, taxable: stTaxable, tax: stTax });
      }
    }

    const monBlock = getBlocks(headerXml, "LegalMonetaryTotal")[0] || "";
    lineExtTotal = parseCentsExact(getFirstText(monBlock, "LineExtensionAmount"));
    allowanceTotal = parseCentsExact(getFirstText(monBlock, "AllowanceTotalAmount")) ?? 0n;
    chargeTotal = parseCentsExact(getFirstText(monBlock, "ChargeTotalAmount")) ?? 0n;
    taxExclTotal = parseCentsExact(getFirstText(monBlock, "TaxExclusiveAmount"));
    taxInclTotal = parseCentsExact(getFirstText(monBlock, "TaxInclusiveAmount"));
    prepaidAmt = parseCentsExact(getFirstText(monBlock, "PrepaidAmount")) ?? 0n;
    roundingAmt = parseCentsExact(getFirstText(monBlock, "PayableRoundingAmount")) ?? 0n;
    payableAmt = parseCentsExact(getFirstText(monBlock, "PayableAmount"));

    const lineTag = rootLocal === "CreditNote" ? "CreditNoteLine" : "InvoiceLine";
    for (const lb of getBlocks(rawXml, lineTag)) {
      const amtDec = parseDecimalScaled(getFirstText(lb, "LineExtensionAmount"));
      if (amtDec !== null) lineSums.push(roundToCentsModes(amtDec).halfUp);
      const itemBlock = getBlocks(lb, "Item")[0] || "";
      const ctcBlock = getBlocks(itemBlock, "ClassifiedTaxCategory")[0] || "";
      const lnCat = getFirstText(ctcBlock, "ID").toUpperCase();
      const lnRateKey = normRateKey(getFirstText(ctcBlock, "Percent"));
      lineVatItems.push({ cat: lnCat, rateKey: lnRateKey, amt: amtDec });
    }
  } else {
    specId = getFirstText(rawXml, "GuidelineSpecifiedDocumentContextParameter") ? getFirstText(getBlocks(rawXml, "GuidelineSpecifiedDocumentContextParameter")[0] || "", "ID") : "";
    const hdr = getBlocks(rawXml, "ExchangedDocument")[0] || "";
    invId = getFirstText(hdr, "ID");
    typeCode = getFirstText(hdr, "TypeCode");
    issueDate = getFirstText(hdr, "DateTimeString");

    const agr = getBlocks(rawXml, "ApplicableHeaderTradeAgreement")[0] || "";
    buyerRef = getFirstText(agr, "BuyerReference");
    const sup = getBlocks(agr, "SellerTradeParty")[0] || "";
    sellerName = getFirstText(sup, "Name");
    sellerVat = getFirstText(getBlocks(sup, "SpecifiedTaxRegistration")[0] || "", "ID");
    sellerCountry = getFirstText(getBlocks(sup, "PostalTradeAddress")[0] || "", "CountryID");
    const sc = getBlocks(sup, "DefinedTradeContact")[0] || "";
    sellerContactName = getFirstText(sc, "PersonName") || getFirstText(sc, "DepartmentName");
    sellerContactPhone = getFirstText(getBlocks(sc, "TelephoneUniversalCommunication")[0] || "", "CompleteNumber");
    sellerContactEmail = getFirstText(getBlocks(sc, "EmailURIUniversalCommunication")[0] || "", "URIID");

    const cus = getBlocks(agr, "BuyerTradeParty")[0] || "";
    buyerName = getFirstText(cus, "Name");
    buyerCountry = getFirstText(getBlocks(cus, "PostalTradeAddress")[0] || "", "CountryID");

    const set = getBlocks(rawXml, "ApplicableHeaderTradeSettlement")[0] || "";
    currency = getFirstText(set, "InvoiceCurrencyCode");
    const pm = getBlocks(set, "SpecifiedTradeSettlementPaymentMeans")[0] || "";
    paymentCode = getFirstText(pm, "TypeCode");
    iban = getFirstText(getBlocks(pm, "PayeePartyCreditorFinancialAccount")[0] || "", "IBANID");

    for (const acBlock of getBlocks(set, "SpecifiedTradeAllowanceCharge")) {
      const indBlock = getBlocks(acBlock, "ChargeIndicator")[0] || "";
      const indRaw = getFirstText(indBlock, "Indicator").toLowerCase();
      if (indRaw !== "true" && indRaw !== "1" && indRaw !== "false" && indRaw !== "0") continue;
      const isCharge = indRaw === "true" || indRaw === "1";
      const ttBlock = getBlocks(acBlock, "CategoryTradeTax")[0] || "";
      const acCat = getFirstText(ttBlock, "CategoryCode").toUpperCase();
      const acRateKey = normRateKey(getFirstText(ttBlock, "RateApplicablePercent"));
      const acAmt = parseDecimalScaled(getFirstText(acBlock, "ActualAmount"));
      docAllowanceCharges.push({ isCharge, cat: acCat, rateKey: acRateKey, amt: acAmt });
    }

    for (const taxBlock of getBlocks(set, "ApplicableTradeTax")) {
      const stCat = getFirstText(taxBlock, "CategoryCode").toUpperCase();
      const stRateDec = parseDecimalScaled(getFirstText(taxBlock, "RateApplicablePercent"));
      const stRateKey = stRateDec ? String(roundToCentsModes(stRateDec).halfUp) : null;
      const stTaxable = parseDecimalScaled(getFirstText(taxBlock, "BasisAmount"));
      const stTax = parseDecimalScaled(getFirstText(taxBlock, "CalculatedAmount"));
      taxSubtotals.push({ cat: stCat, rateDec: stRateDec, rateKey: stRateKey, taxable: stTaxable, tax: stTax });
    }

    const sum = getBlocks(set, "SpecifiedTradeSettlementHeaderMonetarySummation")[0] || "";
    lineExtTotal = parseCentsExact(getFirstText(sum, "LineTotalAmount"));
    allowanceTotal = parseCentsExact(getFirstText(sum, "AllowanceTotalAmount")) ?? 0n;
    chargeTotal = parseCentsExact(getFirstText(sum, "ChargeTotalAmount")) ?? 0n;
    taxExclTotal = parseCentsExact(getFirstText(sum, "TaxBasisTotalAmount"));
    taxTotalAmt = parseCentsExact(getFirstText(sum, "TaxTotalAmount"));
    taxInclTotal = parseCentsExact(getFirstText(sum, "GrandTotalAmount"));
    prepaidAmt = parseCentsExact(getFirstText(sum, "TotalPrepaidAmount")) ?? 0n;
    roundingAmt = parseCentsExact(getFirstText(sum, "RoundingAmount")) ?? 0n;
    payableAmt = parseCentsExact(getFirstText(sum, "DuePayableAmount"));

    for (const lb of getBlocks(rawXml, "IncludedSupplyChainTradeLineItem")) {
      const amtDec = parseDecimalScaled(getFirstText(lb, "LineTotalAmount"));
      if (amtDec !== null) lineSums.push(roundToCentsModes(amtDec).halfUp);
      const lSet = getBlocks(lb, "SpecifiedLineTradeSettlement")[0] || "";
      const lTax = getBlocks(lSet, "ApplicableTradeTax")[0] || "";
      const lnCat = getFirstText(lTax, "CategoryCode").toUpperCase();
      const lnRateKey = normRateKey(getFirstText(lTax, "RateApplicablePercent"));
      lineVatItems.push({ cat: lnCat, rateKey: lnRateKey, amt: amtDec });
    }
  }

  const effectiveProfile =
    profile === "auto"
      ? specId.toLowerCase().includes("xrechnung") || sellerCountry === "DE"
        ? "xrechnung-3.0"
        : "en16931"
      : profile;

  // Mandatory EN 16931 Core Business Rules
  if (!invId) add("BR-02", "ERROR", "BT-1", "Missing invoice number", "Invoice number (BT-1) is mandatory.", "Populate BT-1 invoice ID.");
  if (!issueDate) add("BR-03", "ERROR", "BT-2", "Missing invoice issue date", "Invoice issue date (BT-2) is mandatory.", "Populate BT-2 issue date (YYYY-MM-DD / YYYYMMDD).");
  if (!typeCode) add("BR-04", "ERROR", "BT-3", "Missing invoice type code", "Invoice type code (BT-3) is mandatory.", "Use 380 (Commercial Invoice) or 381 (Credit Note).");
  if (!/^[A-Z]{3}$/.test(currency)) add("BR-05", "ERROR", "BT-5", "Invalid or missing currency code", `Currency '${currency || "(empty)"}' is not a valid ISO 4217 code.`, "Set BT-5 to EUR or valid ISO 4217 code.");
  if (!sellerName) add("BR-06", "ERROR", "BT-27", "Missing seller name", "Seller legal name (BT-27) is mandatory.", "Populate seller legal name.");
  if (!buyerName) add("BR-07", "ERROR", "BT-44", "Missing buyer name", "Buyer legal name (BT-44) is mandatory.", "Populate buyer legal name.");
  if (!/^[A-Z]{2}$/.test(sellerCountry)) add("BR-09", "ERROR", "BT-40", "Missing seller country code", "Seller country code (BT-40) must be ISO 3166-1 alpha-2.", "Set seller country code (e.g., DE).");
  if (!/^[A-Z]{2}$/.test(buyerCountry)) add("BR-11", "ERROR", "BT-55", "Missing buyer country code", "Buyer country code (BT-55) must be ISO 3166-1 alpha-2.", "Set buyer country code (e.g., DE).");
  if (!lineSums.length) add("BR-16", "ERROR", "BG-25", "No invoice lines found", "At least one invoice line (BG-25) is required.", "Include at least one invoice line item.");

  // Exact BigInt cent arithmetic rules (BR-CO-10, BR-CO-13, BR-CO-15, BR-CO-16 — zero 1-cent tolerance)
  if (lineSums.length && lineExtTotal !== null) {
    const sumLines = lineSums.reduce((a, b) => a + b, 0n);
    if (sumLines !== lineExtTotal) {
      add("BR-CO-10", "ERROR", "BT-106", "Line total mismatch", `Sum of invoice lines (${formatCentsBigInt(sumLines)}) != BT-106 (${formatCentsBigInt(lineExtTotal)}).`, "Recalculate BT-106 as exact sum of line net amounts.");
    }
  }
  if (lineExtTotal !== null && taxExclTotal !== null) {
    const expectedTaxExcl = lineExtTotal - allowanceTotal + chargeTotal;
    if (expectedTaxExcl !== taxExclTotal) {
      add(
        "BR-CO-13",
        "ERROR",
        "BT-109",
        "Tax exclusive amount mismatch (BR-CO-13)",
        `BT-106 (${formatCentsBigInt(lineExtTotal)}) - BT-107 (${formatCentsBigInt(allowanceTotal)}) + BT-108 (${formatCentsBigInt(chargeTotal)}) != BT-109 (${formatCentsBigInt(taxExclTotal)}).`,
        "Ensure BT-109 equals BT-106 - AllowanceTotal (BT-107) + ChargeTotal (BT-108)."
      );
    }
  }
  if (taxExclTotal !== null && taxTotalAmt !== null && taxInclTotal !== null) {
    if (taxExclTotal + taxTotalAmt !== taxInclTotal) {
      add(
        "BR-CO-15",
        "ERROR",
        "BT-112",
        "Tax inclusive total mismatch (BR-CO-15)",
        `BT-109 (${formatCentsBigInt(taxExclTotal)}) + BT-110 (${formatCentsBigInt(taxTotalAmt)}) != BT-112 (${formatCentsBigInt(taxInclTotal)}).`,
        "Ensure BT-112 (TaxInclusiveAmount / GrandTotalAmount) equals BT-109 + BT-110."
      );
    }
  }
  if (taxInclTotal !== null && payableAmt !== null) {
    const expectedPayable = taxInclTotal - prepaidAmt + roundingAmt;
    if (expectedPayable !== payableAmt) {
      add(
        "BR-CO-16",
        "ERROR",
        "BT-115",
        "Payable amount mismatch (BR-CO-16)",
        `BT-112 (${formatCentsBigInt(taxInclTotal)}) - BT-113 (${formatCentsBigInt(prepaidAmt)}) + BT-114 (${formatCentsBigInt(roundingAmt)}) != BT-115 (${formatCentsBigInt(payableAmt)}).`,
        "Ensure BT-115 (PayableAmount / DuePayableAmount) equals BT-112 - Prepaid + Rounding."
      );
    }
  }

  // EN 16931 BG-23 VAT breakdown checks (BR-CO-17, BR-S-08, BR-S-09) — exact parity with live web validator
  if (taxSubtotals.length) {
    const sLinesComplete = lineVatItems.every((x) => x.cat !== "S" || (x.rateKey !== null && x.amt !== null));
    const hasSLines = lineVatItems.some((x) => x.cat === "S");
    const sAcComplete = docAllowanceCharges.every((x) => x.cat !== "S" || (x.rateKey !== null && x.amt !== null));
    const sSubByRate = new Map();
    let brCo17Fired = false;
    let brS09Fired = false;

    for (const st of taxSubtotals) {
      if (st.rateKey === null || st.taxable === null) continue;
      if (st.cat === "S") {
        const prev = sSubByRate.get(st.rateKey) || ZERO_DEC;
        sSubByRate.set(st.rateKey, addDecimals(prev, st.taxable));
      }
      if (st.tax !== null && st.rateDec !== null) {
        const prod = mulDecimals(st.taxable, st.rateDec);
        const div100 = { val: prod.val, scale: prod.scale + 2 };
        const expModes = roundToCentsModes(div100);
        const actCents = roundToCentsModes(st.tax).halfUp;
        if (actCents !== expModes.halfUp && actCents !== expModes.halfEven) {
          if (!brCo17Fired) {
            add(
              "BR-CO-17",
              "ERROR",
              "BT-117",
              "VAT breakdown tax amount mismatch (BR-CO-17)",
              `BT-117 (${formatCentsBigInt(actCents)}) != rounded BT-116 * BT-119 / 100 (${formatCentsBigInt(expModes.halfUp)}).`,
              "Recalculate BT-117 per BG-23 VAT breakdown from corrected taxable base BT-116 and rate BT-119."
            );
            brCo17Fired = true;
          }
          if (st.cat === "S" && !brS09Fired) {
            add(
              "BR-S-09",
              "ERROR",
              "BT-117",
              "Standard-rated VAT amount mismatch (BR-S-09)",
              `Category 'S' BT-117 (${formatCentsBigInt(actCents)}) != rounded BT-116 * BT-119 / 100 (${formatCentsBigInt(expModes.halfUp)}).`,
              "Recalculate category 'S' BT-117 as rounded BT-116 * BT-119 / 100."
            );
            brS09Fired = true;
          }
        }
      }
    }

    if (sSubByRate.size && hasSLines && sLinesComplete && sAcComplete) {
      for (const [rateKey, actualBasis] of sSubByRate.entries()) {
        let expectedBasis = ZERO_DEC;
        for (const li of lineVatItems) {
          if (li.cat === "S" && li.rateKey === rateKey && li.amt !== null) {
            expectedBasis = addDecimals(expectedBasis, li.amt);
          }
        }
        for (const ac of docAllowanceCharges) {
          if (ac.cat === "S" && ac.rateKey === rateKey && ac.amt !== null) {
            expectedBasis = ac.isCharge ? addDecimals(expectedBasis, ac.amt) : subDecimals(expectedBasis, ac.amt);
          }
        }
        const expModes = roundToCentsModes(expectedBasis);
        const actCents = roundToCentsModes(actualBasis).halfUp;
        if (actCents !== expModes.halfUp && actCents !== expModes.halfEven) {
          add(
            "BR-S-08",
            "ERROR",
            "BT-116",
            "Standard-rated taxable base mismatch (BR-S-08)",
            `Category 'S' BT-116 (${formatCentsBigInt(actCents)}) != sum(BT-131) + BG-21 - BG-20 (${formatCentsBigInt(expModes.halfUp)}).`,
            "Include all category 'S' BG-20 document allowances (subtract) and BG-21 charges (add) in BT-116."
          );
          break;
        }
      }
    }
  }
  if (iban && !validateIban(iban)) {
    add("IBAN-MOD97", "ERROR", "BT-84", "Invalid IBAN checksum", `IBAN '${iban}' failed ISO 13616 Mod-97 check.`, "Fix the seller payment IBAN (BT-84).");
  }

  // German XRechnung 3.0.2 business rules
  if (effectiveProfile === "xrechnung-3.0") {
    if (!buyerRef) {
      add("BR-DE-15", "ERROR", "BT-10", "Missing BuyerReference / Leitweg-ID", "XRechnung requires BT-10 BuyerReference (Leitweg-ID for B2G or buyer reference for B2B).", "Populate BT-10 BuyerReference.");
    } else {
      const lw = validateLeitwegId(buyerRef);
      if (lw.looksLikeLeitweg && !lw.valid) {
        add(
          "BR-DE-15-CHECKSUM",
          "ERROR",
          "BT-10",
          "Invalid Leitweg-ID Mod-97 check digit",
          `Leitweg-ID '${buyerRef}' has check digit '${lw.provided}', expected '${lw.expected}'.`,
          `Replace the last two digits with '${lw.expected}'.`
        );
      }
    }
    if (!paymentCode) {
      add("BR-DE-1", "ERROR", "BG-16", "Missing payment instructions (BR-DE-1)", "XRechnung requires payment instructions (BG-16 PaymentMeans).", "Provide PaymentMeansCode (e.g. 58 SEPA) and seller IBAN (BT-84).");
    } else if (SEPA_PAYMENT_CODES.has(paymentCode) && !iban) {
      add("BR-DE-1", "ERROR", "BT-84", "Missing IBAN for SEPA payment", `PaymentMeansCode ${paymentCode} requires an IBAN (BT-84).`, "Provide seller IBAN in PayeeFinancialAccount/ID.");
    }
    if (!sellerContactName || !sellerContactPhone || !sellerContactEmail) {
      add(
        "BR-DE-2",
        "ERROR",
        "BG-6",
        "Incomplete seller contact (BR-DE-2)",
        "XRechnung requires seller contact name (BT-41), telephone (BT-42), AND email (BT-43).",
        "Populate Contact Name, Telephone, and ElectronicMail on the seller party."
      );
    }
    if (typeCode && !ALLOWED_TYPE_CODES.has(typeCode)) {
      add("BR-DE-17", "ERROR", "BT-3", "Unsupported XRechnung invoice type code", `TypeCode '${typeCode}' is outside the allowed XRechnung 3.0.2 set.`, "Use 380, 381, 384, 389, 326, 875, 876, or 877.");
    }
    if (!sellerVat) {
      add("BR-DE-16", "WARNING", "BT-31", "Seller VAT ID / Tax Number missing", "German invoices normally require seller USt-IdNr. (BT-31) or Steuernummer (BT-32).", "Include seller VAT ID (BT-31) or tax number (BT-32).");
    }
    if (specId && specId !== XRECHNUNG_3_0_SPEC_ID && !specId.includes("en16931")) {
      add("BR-DE-21", "WARNING", "BT-24", "Non-standard CustomizationID", `Found '${specId}'; XRechnung 3.0.2 expects '${XRECHNUNG_3_0_SPEC_ID}'.`, "Update BT-24 CustomizationID for XRechnung 3.0.2.");
    }
  }

  // Fail-closed KoSIT v1.6.3 XPTY0004 silent-crash guard (itplr-kosit/validator#214 & xrechnung#148)
  scanXpty0004SilentCrash(rawXml, isUbl, rootLocal, add);

  return finalize(fileLabel, syntax, effectiveProfile, findings, {
    invoiceId: invId,
    issueDate,
    currency,
    payableAmount: payableAmt !== null ? Number(formatCentsBigInt(payableAmt)) : null,
  });
}

function finalize(fileLabel, syntax, profile, findings, summary = {}) {
  const enriched = findings.map((f) => ({
    ...f,
    doc_url: f.doc_url || resolveRuleDocUrl(f.rule_id, `${f.bt || ""} ${f.title || ""} ${f.message || ""}`),
  }));
  const errorCount = enriched.filter((f) => f.severity === "ERROR").length;
  const warningCount = enriched.filter((f) => f.severity === "WARNING").length;
  const valid = errorCount === 0;
  return {
    file: fileLabel,
    valid,
    validEn16931: valid,
    complianceStatus: valid ? "VALID" : "INVALID",
    zeroEgress: true,
    syntax,
    profile,
    errorCount,
    warningCount,
    summary,
    findings: enriched,
    ruleDocsUrl: RULE_DOCS_URL,
    benchmarkStudyUrl: BENCHMARK_STUDY_URL,
    ...(valid ? {} : { kositReportUrl: KOSIT_REPORT_URL, fixPackUrl: FIX_PACK_URL }),
    ...(/^(?:1|true|yes)$/i.test(String(process.env.LIEBREICH_NO_HINTS || "").trim()) ? {} : { _meta: buildHostedMeta("local-preflight-zero-egress") }),
  };
}

export function validateLocalInvoiceFile(filePath, { profile = "auto" } = {}) {
  const buf = fs.readFileSync(filePath);
  const isPdf = buf.subarray(0, 5).toString("latin1") === "%PDF-" || filePath.toLowerCase().endsWith(".pdf");
  if (isPdf) {
    const xmlBuf = extractXmlFromPdfBuffer(buf);
    if (!xmlBuf) {
      return finalize(filePath, "PDF (no embedded EN 16931 XML)", profile, [
        {
          rule_id: "ZUGFERD-NO-XML",
          severity: "ERROR",
          bt: "PDF/A-3",
          title: "No embedded EN 16931 / Factur-X XML found in PDF",
          message: "The PDF does not contain an extractable UBL or CII XML stream.",
          remediation: "Embed a valid EN 16931 XML attachment (factur-x.xml / zugferd-invoice.xml).",
        },
      ]);
    }
    const res = validateXmlBuffer(xmlBuf, { fileLabel: filePath, profile });
    res.syntax = `ZUGFeRD/Factur-X PDF (${res.syntax})`;
    return res;
  }
  return validateXmlBuffer(buf, { fileLabel: filePath, profile });
}

export function runLocalValidatorCli(argv = process.argv.slice(2)) {
  let asJson = false;
  let erpTicket = false;
  let quiet = /^(?:1|true|yes)$/i.test(String(process.env.LIEBREICH_NO_HINTS || "").trim());
  let profile = "auto";
  const files = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--json") asJson = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--erp-ticket") erpTicket = true;
    else if (a === "--profile" && argv[i + 1]) {
      profile = argv[i + 1];
      i += 1;
    } else if (a === "-h" || a === "--help") {
      console.log(`Liebreich Zero-Egress Local XRechnung 3.0.2 / ZUGFeRD 2.3 / EN 16931 Validator
Usage:
  xrechnung-en16931-check <invoice.xml|zugferd.pdf> [...] [--profile auto|xrechnung-3.0|en16931] [--json] [--erp-ticket]
  npx -y liebreich-mcp-compliance xrechnung-local <invoice.xml|zugferd.pdf> [--json] [--erp-ticket]

Flags:
  --profile <auto|xrechnung-3.0|en16931>  Validation profile (default: auto)
  --json                                  Emit machine-readable JSON
  --erp-ticket                            Emit a zero-PII, zero-path, zero-amount German ERP support acceptance template

100% local offline validation — 0 network calls, 0 bytes uploaded (GDPR / GoBD-safe).`);
      return 0;
    } else if (!a.startsWith("-")) {
      files.push(a);
    }
  }
  if (!files.length) {
    console.error("Usage: xrechnung-en16931-check <invoice.xml|zugferd.pdf> [--profile auto|xrechnung-3.0|en16931] [--json] [--erp-ticket]");
    return 2;
  }
  const results = [];
  let allValid = true;
  for (const fp of files) {
    if (!fs.existsSync(fp)) {
      console.error(`File not found: ${fp}`);
      return 2;
    }
    const res = validateLocalInvoiceFile(fp, { profile });
    if (!res.valid) allValid = false;
    results.push(res);
  }
  if (erpTicket) {
    const ticket = buildErpTicketTemplate(results);
    if (asJson) {
      const failingRules = [...new Set(results.flatMap((r) => (r.findings || []).filter((f) => f.severity === "ERROR").map((f) => f.rule_id)))];
      console.log(JSON.stringify({ zeroEgress: true, zeroPii: true, valid: allValid, failingRules, erpTicket: ticket }, null, 2));
    } else {
      console.log(ticket);
    }
    return allValid ? 0 : 1;
  }
  const out = results.length === 1 ? results[0] : { valid: allValid, zeroEgress: true, filesChecked: results.length, files: results };
  if (asJson) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    for (const r of results) {
      console.log(`\n=== Zero-Egress EN 16931 / XRechnung Check: ${r.file} -> ${r.valid ? "PASS" : "FAIL"} ===`);
      console.log(`  Syntax / Profile : ${r.syntax} | ${r.profile} | Errors: ${r.errorCount} | Warnings: ${r.warningCount}`);
      for (const f of r.findings) {
        console.log(`  [${f.severity}] ${f.rule_id} (${f.bt}): ${f.message}`);
        console.log(`    Docs: ${f.doc_url || resolveRuleDocUrl(f.rule_id, `${f.bt || ""} ${f.message || ""}`)}`);
      }
    }
  }
  if (!allValid) {
    if (!quiet) console.error(FIX_PACK_HINT);
    return 1;
  }
  if (!quiet && !asJson) {
    console.error(PASS_AUDITOR_HINT);
  }
  return 0;
}

let isDirect = false;
if (process.argv[1]) {
  try {
    isDirect = fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    isDirect = false;
  }
}
if (isDirect) {
  process.exit(runLocalValidatorCli());
}
