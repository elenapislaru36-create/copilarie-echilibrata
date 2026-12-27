/*
 * PDF-ul facturii: se face și încape pe o pagină și în cazul cel mai lung.
 * Rulare din rădăcina proiectului: node --experimental-strip-types --test lib/__tests__/
 * Literele cu diacritice se verifică privind fișierul: testul nu le poate vedea.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderInvoicePdf, type InvoicePdfData } from "../invoice-pdf.ts";
import { INVOICE_ITEMS_MAX, INVOICE_QTY_MAX, ISSUER_LIMITS, PRICE_MAX_BANI, SERVICE_NAME_MAX } from "../invoices.ts";

/** Text lung, cu litere late și fără spații: cazul cel mai greu de așezat. */
const long = (length: number) => "ȘMĂȚW".repeat(length).slice(0, length);

test("cazul maxim: 10 poziții și toate textele la limită → un PDF de o pagină", async () => {
  const total = PRICE_MAX_BANI * INVOICE_QTY_MAX;
  const invoice: InvoicePdfData = {
    number: 123456,
    client_name: long(80),
    issuer: {
      name: long(ISSUER_LIMITS.name),
      idno: long(ISSUER_LIMITS.idno),
      address: long(ISSUER_LIMITS.address),
      bank: long(ISSUER_LIMITS.bank),
      iban: long(ISSUER_LIMITS.iban),
      is_demo: true,
    },
    items: Array.from({ length: INVOICE_ITEMS_MAX }, () => ({
      service_id: "11111111-1111-4111-8111-111111111111",
      name: long(SERVICE_NAME_MAX),
      qty: INVOICE_QTY_MAX,
      price_bani: PRICE_MAX_BANI,
      total_bani: total,
    })),
    total_bani: total * INVOICE_ITEMS_MAX,
    issued_on: "2026-12-31",
    due_on: "2027-03-31",
  };
  const pdf = await renderInvoicePdf(invoice);
  assert.equal(pdf.subarray(0, 5).toString("latin1"), "%PDF-");
  assert.equal(pdf.toString("latin1").match(/\/Type \/Page\b(?!s)/g)?.length, 1);
  assert.ok(pdf.length < 1024 * 1024, "mai mic decât limita bucket-ului (1 MB)");
});
