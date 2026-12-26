#!/usr/bin/env node
/**
 * 100% Zero-Egress Local EN 16931 / XRechnung 3.0.2 / ZUGFeRD 2.3 PDF+XML Validator
 * Pure Node.js 18+ stdlib (zero npm dependencies, zero network calls, GDPR/GoBD-safe).
 */

import fs from "node:fs";
import zlib from "node:zlib";

export const XRECHNUNG_3_0_SPEC_ID = "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0";
export const ALLOWED_TYPE_CODES = new Set(["326", "380", "381", "384", "389", "875", "876", "877"]);
export const SEPA_PAYMENT_CODES = new Set(["30", "58", "59"]);
export const RULE_DOCS_URL = "https://liebreichsoftware.com/tools/de/xrechnung-fehler/";
export const KOSIT_REPORT_URL = "https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#kosit-bridge-title";
export const DIAGNOSE_URL = "https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung";
export const FIX_PACK_URL = "https://liebreichsoftware.com/de/e-rechnung-48h-fix/";
export const RULE_DOC_URLS = Object.freeze({
  "BR-CO-10": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-11": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-12": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-13": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-14": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-CO-15": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-15/",
  "BR-CO-16": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-S-08": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
  "BR-S-09": "https://liebreichsoftware.com/tools/de/xrechnung-fehler/br-co-10-summenfehler/",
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
export const FIX_PACK_HINT =
  "Rejected e-invoice before 01.01.2027? KoSIT Validator Report (€19 final § 19 UStG): https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#kosit-bridge-title | €19 Single-Error Diagnosis (0 upload): https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/#diagnose-ohne-rechnung | 48h Export Fix (up to 5 files, €390 final § 19 UStG): https://liebreichsoftware.com/de/e-rechnung-48h-fix/ | 23 Error Guides: https://liebreichsoftware.com/tools/de/xrechnung-fehler/";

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

function toCents(raw) {
  const s = String(raw || "").trim().replace(",", ".");
  if (!/^-?\d+(?:\.\d+)?$/.test(s)) return null;
  const val = Number(s);
  if (!Number.isFinite(val)) return null;
  return Math.round(val * 100);
}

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
  let taxExclTotal = null;
  let taxTotalAmt = null;
  let taxInclTotal = null;
  let payableAmt = null;
  let lineSums = [];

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

    const taxTotBlock = getBlocks(rawXml, "TaxTotal")[0] || "";
    taxTotalAmt = toCents(getFirstText(taxTotBlock, "TaxAmount"));

    const monBlock = getBlocks(rawXml, "LegalMonetaryTotal")[0] || "";
    lineExtTotal = toCents(getFirstText(monBlock, "LineExtensionAmount"));
    taxExclTotal = toCents(getFirstText(monBlock, "TaxExclusiveAmount"));
    taxInclTotal = toCents(getFirstText(monBlock, "TaxInclusiveAmount"));
    payableAmt = toCents(getFirstText(monBlock, "PayableAmount"));

    const lineTag = rootLocal === "CreditNote" ? "CreditNoteLine" : "InvoiceLine";
    for (const lb of getBlocks(rawXml, lineTag)) {
      const c = toCents(getFirstText(lb, "LineExtensionAmount"));
      if (c !== null) lineSums.push(c);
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

    const sum = getBlocks(set, "SpecifiedTradeSettlementHeaderMonetarySummation")[0] || "";
    lineExtTotal = toCents(getFirstText(sum, "LineTotalAmount"));
    taxExclTotal = toCents(getFirstText(sum, "TaxBasisTotalAmount"));
    taxTotalAmt = toCents(getFirstText(sum, "TaxTotalAmount"));
    taxInclTotal = toCents(getFirstText(sum, "GrandTotalAmount"));
    payableAmt = toCents(getFirstText(sum, "DuePayableAmount"));

    for (const lb of getBlocks(rawXml, "IncludedSupplyChainTradeLineItem")) {
      const c = toCents(getFirstText(lb, "LineTotalAmount"));
      if (c !== null) lineSums.push(c);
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

  // Arithmetic rules (BR-CO-10, BR-CO-13, BR-CO-15)
  if (lineSums.length && lineExtTotal !== null) {
    const sumLines = lineSums.reduce((a, b) => a + b, 0);
    if (Math.abs(sumLines - lineExtTotal) > 1) {
      add("BR-CO-10", "ERROR", "BT-106", "Line total mismatch", `Sum of invoice lines (${(sumLines / 100).toFixed(2)}) != BT-106 (${(lineExtTotal / 100).toFixed(2)}).`, "Recalculate BT-106 as exact sum of line net amounts.");
    }
  }
  if (taxExclTotal !== null && taxTotalAmt !== null && taxInclTotal !== null) {
    if (Math.abs(taxExclTotal + taxTotalAmt - taxInclTotal) > 1) {
      add(
        "BR-CO-15",
        "ERROR",
        "BT-112",
        "Tax inclusive total mismatch (BR-CO-15)",
        `BT-109 (${(taxExclTotal / 100).toFixed(2)}) + BT-110 (${(taxTotalAmt / 100).toFixed(2)}) != BT-112 (${(taxInclTotal / 100).toFixed(2)}).`,
        "Ensure BT-112 (TaxInclusiveAmount / GrandTotalAmount) equals BT-109 + BT-110."
      );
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

  return finalize(fileLabel, syntax, effectiveProfile, findings, {
    invoiceId: invId,
    issueDate,
    currency,
    payableAmount: payableAmt !== null ? Number((payableAmt / 100).toFixed(2)) : null,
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
    ...(valid ? {} : { kositReportUrl: KOSIT_REPORT_URL, fixPackUrl: FIX_PACK_URL }),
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
  let profile = "auto";
  const files = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--json") asJson = true;
    else if (a === "--profile" && argv[i + 1]) {
      profile = argv[i + 1];
      i += 1;
    } else if (a === "-h" || a === "--help") {
      console.log(`Liebreich Zero-Egress Local XRechnung 3.0.2 / ZUGFeRD 2.3 / EN 16931 Validator
Usage:
  xrechnung-en16931-check <invoice.xml|zugferd.pdf> [...] [--profile auto|xrechnung-3.0|en16931] [--json]
  npx -y liebreich-mcp-compliance xrechnung-local <invoice.xml|zugferd.pdf> [--json]

100% local offline validation — 0 network calls, 0 bytes uploaded (GDPR / GoBD-safe).`);
      return 0;
    } else if (!a.startsWith("-")) {
      files.push(a);
    }
  }
  if (!files.length) {
    console.error("Usage: xrechnung-en16931-check <invoice.xml|zugferd.pdf> [--profile auto|xrechnung-3.0|en16931] [--json]");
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
    console.error(FIX_PACK_HINT);
    return 1;
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(runLocalValidatorCli());
}
