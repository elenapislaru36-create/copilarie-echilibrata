/*
 * Facturile: prețuri, poziții, numere, rezultatul trimiterii.
 * Rulare: node --experimental-strip-types --test lib/__tests__/
 * Limitele de aici sunt aceleași ca în supabase/facturi.sql.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { formatDay, formatLei, invoiceNumber, parseInvoiceItems, parsePriceToBani, printableName, sendOutcome } from "../invoices.ts";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const NBSP = "\u00a0";

describe("parsePriceToBani", () => {
  for (const [text, bani] of [
    ["1500", 150000],
    ["1 500,50", 150050],
    [`1${NBSP}500,50`, 150050],
    ["1500.5", 150050],
    ["0,29", 29],
    ["19,99", 1999],
    ["1000000", 100000000],
  ] as const) {
    test(`„${text}” → ${bani}`, () => assert.equal(parsePriceToBani(text), bani));
  }
  for (const text of ["", " ", "0", "0,00", "-5", "12,345", "1.500", "1000000,01", "abc", "12 lei", "1e3", null, 15]) {
    test(`refuz: ${JSON.stringify(text)}`, () => assert.equal(parsePriceToBani(text), null));
  }
});

describe("formatLei", () => {
  test("mii separate cu spațiu neîntrerupt", () => assert.equal(formatLei(150050), `1${NBSP}500,50${NBSP}lei`));
  test("milioane", () => assert.equal(formatLei(10000000001), `100${NBSP}000${NBSP}000,01${NBSP}lei`));
  test("0 și 5 bani", () => {
    assert.equal(formatLei(0), `0,00${NBSP}lei`);
    assert.equal(formatLei(5), `0,05${NBSP}lei`);
  });
});

describe("invoiceNumber", () => {
  test("cel puțin 4 cifre", () => {
    assert.equal(invoiceNumber(1), "CE-0001");
    assert.equal(invoiceNumber(12345), "CE-12345");
  });
});

describe("parseInvoiceItems", () => {
  const uuid = (i: number) => `33333333-3333-4333-8333-${String(i).padStart(12, "0")}`;
  test("limitele acceptate", () => {
    assert.deepEqual(parseInvoiceItems([{ service_id: A, qty: 1 }, { service_id: B, qty: 100 }]), [
      { service_id: A, qty: 1 },
      { service_id: B, qty: 100 },
    ]);
    assert.equal(parseInvoiceItems(Array.from({ length: 10 }, (_, i) => ({ service_id: uuid(i), qty: 1 })))?.length, 10);
  });
  test("câmpurile în plus (de exemplu un preț din browser) nu trec", () => {
    assert.deepEqual(parseInvoiceItems([{ service_id: A, qty: 1, price_bani: 1 }]), [{ service_id: A, qty: 1 }]);
  });
  test("refuzuri", () => {
    for (const qty of [0, 101, 1.5, -1, "2", null, NaN]) assert.equal(parseInvoiceItems([{ service_id: A, qty }]), null);
    assert.equal(parseInvoiceItems([]), null);
    assert.equal(parseInvoiceItems(Array.from({ length: 11 }, (_, i) => ({ service_id: uuid(i), qty: 1 }))), null);
    assert.equal(parseInvoiceItems([{ service_id: "x", qty: 1 }]), null);
    assert.equal(parseInvoiceItems([{ service_id: A, qty: 1 }, { service_id: A, qty: 2 }]), null);
    for (const value of [null, "[]", {}, [null], [1]]) assert.equal(parseInvoiceItems(value), null);
  });
});

describe("formatDay", () => {
  test("ziua rămâne aceeași în orice fus orar", () => {
    assert.equal(formatDay("2026-12-31"), "31.12.2026");
    assert.equal(formatDay("2027-01-01"), "01.01.2027");
  });
});

describe("printableName", () => {
  test("numele obișnuite rămân neschimbate", () => {
    for (const name of ["Ștefăniță Țurcanu", "Анна Попеску", "Ana-Maria O'Neil (mama)"]) assert.equal(printableName(name), name);
  });
  test("emoji și scrierile pe care fontul nu le are nu lasă pătrățele goale", () => {
    assert.equal(printableName("Ana 🌸 Popescu ❤️"), "Ana Popescu");
    assert.equal(printableName("王 Ana"), "Ana");
    assert.equal(printableName("Ana\u00a0Popescu\tMaria"), "Ana Popescu Maria");
    assert.equal(printableName("🌸🌸"), "Client");
  });
});

describe("sendOutcome", () => {
  test("Telegram a primit", () => assert.equal(sendOutcome({ status: 200, ok: true }), "sent"));
  test("refuz clar: nu a ajuns", () => {
    for (const status of [400, 403]) assert.equal(sendOutcome({ status, ok: false }), "refused");
  });
  test("nu a ajuns, dar nu din cauza clientului: token greșit, prea multe mesaje", () => {
    for (const status of [401, 404, 413, 429]) assert.equal(sendOutcome({ status, ok: false }), "failed");
  });
  test("rezultat nesigur: timp expirat, eroare de server, răspuns neînțeles", () => {
    assert.equal(sendOutcome(null), "unknown");
    assert.equal(sendOutcome({ status: 502, ok: false }), "unknown");
    assert.equal(sendOutcome({ status: 200, ok: false }), "unknown");
  });
});
