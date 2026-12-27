/*
 * Testele regulilor pentru legătura CRM ↔ Claude (fără bază de date, fără rețea).
 * Rulare: node --experimental-strip-types --test lib/__tests__/
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { isBearerAuthorized } from "../bearer-auth.ts";
import { periodRange, searchQuery, shortName, toClientView } from "../mcp-format.ts";

describe("isBearerAuthorized", () => {
  const secret = "a".repeat(32);

  test("tokenul corect trece", () => {
    assert.equal(isBearerAuthorized(`Bearer ${secret}`, secret), true);
    assert.equal(isBearerAuthorized(`bearer ${secret}`, secret), true);
  });

  test("fără token, token greșit sau fără „Bearer” → refuz", () => {
    for (const header of [null, "", "Bearer", "Bearer ", secret, `Basic ${secret}`, `Bearer ${secret}x`, `Bearer ${"b".repeat(32)}`]) {
      assert.equal(isBearerAuthorized(header, secret), false, String(header));
    }
  });

  test("variabila lipsă, goală sau scurtă → refuz, chiar dacă tokenul coincide", () => {
    assert.equal(isBearerAuthorized("Bearer ", undefined), false);
    assert.equal(isBearerAuthorized("Bearer undefined", undefined), false);
    assert.equal(isBearerAuthorized("Bearer ", ""), false);
    const short = "a".repeat(31);
    assert.equal(isBearerAuthorized(`Bearer ${short}`, short), false);
  });
});

describe("shortName", () => {
  const cases: [string, string][] = [
    ["Ana Popescu", "Ana P."],
    ["  Ștefan   Țurcanu ", "Ștefan Ț."],
    ["Ana Maria Popescu", "Ana P."],
    ["Ana-Maria Popescu", "Ana-Maria P."],
    ["Ana", "Ana"],
    ["Ana_Popescu", "Ana"],
    ["A @user", "A"],
    ["069123456", "Fără nume"],
    ["+37369123456", "Fără nume"],
    ["069123456 Ana", "Fără nume"],
    ["Ana 069123456", "Ana"],
    ["Ana069123456", "Ana"],
    ["", "Fără nume"],
    ["   ", "Fără nume"],
    ["-", "Fără nume"],
    ["Анна Попеску", "Анна П."],
  ];
  for (const [input, expected] of cases) {
    test(`„${input}” → „${expected}”`, () => assert.equal(shortName(input), expected));
  }

  test("primul cuvânt are cel mult 30 de caractere", () => {
    assert.equal(shortName("a".repeat(60)), "a".repeat(30));
  });
});

describe("periodRange", () => {
  const iso = (range: ReturnType<typeof periodRange>) =>
    range && [range.from.toISOString(), range.to.toISOString()];

  test("azi, pe ora Chișinăului: 23:30 UTC e deja ziua următoare", () => {
    const now = new Date("2026-12-27T23:30:00Z");
    assert.deepEqual(iso(periodRange({ perioada: "azi" }, now)), ["2026-12-27T22:00:00.000Z", "2026-12-28T22:00:00.000Z"]);
    assert.deepEqual(iso(periodRange({ perioada: "ieri" }, now)), ["2026-12-26T22:00:00.000Z", "2026-12-27T22:00:00.000Z"]);
  });

  test("7 și 30 de zile includ ziua de azi", () => {
    const now = new Date("2026-12-27T10:00:00Z");
    assert.deepEqual(iso(periodRange({ perioada: "7_zile" }, now)), ["2026-12-20T22:00:00.000Z", "2026-12-27T22:00:00.000Z"]);
    assert.deepEqual(iso(periodRange({ perioada: "30_zile" }, now)), ["2026-11-27T22:00:00.000Z", "2026-12-27T22:00:00.000Z"]);
  });

  test("luna curentă, la trecerea dintre ani", () => {
    const now = new Date("2026-12-31T22:30:00Z"); // 1 ianuarie, 00:30 la Chișinău
    assert.deepEqual(iso(periodRange({ perioada: "luna_curenta" }, now)), ["2026-12-31T22:00:00.000Z", "2027-01-01T22:00:00.000Z"]);
  });

  test("zilele cu schimbarea orei au 23 și 25 de ore", () => {
    const now = new Date("2026-12-27T10:00:00Z");
    assert.deepEqual(iso(periodRange({ de_la: "2026-03-29", pana_la: "2026-03-29" }, now)), ["2026-03-28T22:00:00.000Z", "2026-03-29T21:00:00.000Z"]);
    assert.deepEqual(iso(periodRange({ de_la: "2026-10-25", pana_la: "2026-10-25" }, now)), ["2026-10-24T21:00:00.000Z", "2026-10-25T22:00:00.000Z"]);
  });

  test("datele greșite → null", () => {
    const now = new Date("2026-12-27T10:00:00Z");
    for (const input of [
      {},
      { de_la: "2026-02-30", pana_la: "2026-03-01" },
      { de_la: "2026-03-02", pana_la: "2026-03-01" },
      { de_la: "2026-03-01" },
      { pana_la: "2026-03-01" },
      { de_la: "01.03.2026", pana_la: "02.03.2026" },
      { perioada: "azi" as const, de_la: "2026-03-01", pana_la: "2026-03-02" },
    ]) {
      assert.equal(periodRange(input, now), null, JSON.stringify(input));
    }
  });
});

describe("searchQuery", () => {
  test("cuvinte din nume", () => {
    assert.deepEqual(searchQuery("Ana Popescu"), { words: ["Ana", "Popescu"], last3: null });
    assert.deepEqual(searchQuery("  Ionuț "), { words: ["Ionuț"], last3: null });
    assert.deepEqual(searchQuery("Ana-Maria"), { words: ["Ana", "Maria"], last3: null });
  });

  test("„Ana P.” (cum apare în răspunsuri): inițiala se ignoră", () => {
    assert.deepEqual(searchQuery("Ana P."), { words: ["Ana"], last3: null });
  });

  test("exact 3 cifre", () => {
    assert.deepEqual(searchQuery(" 456 "), { words: [], last3: "456" });
    assert.deepEqual(searchQuery("•••456"), { words: [], last3: "456" });
  });

  test("orice altceva → refuz", () => {
    for (const text of ["", "   ", "0456", "45", "069123456", "+373 69 123 456", "Ana 456", "a", "%", "Ana%", "Ana,notes", 'Ana"', "(Ana)", "*", "unu doi trei patru cinci"]) {
      assert.equal(searchQuery(text), null, text);
    }
  });
});

describe("toClientView", () => {
  test("ies doar câmpurile permise, cu numele scurt și telefonul ascuns", () => {
    const row = {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Ana Popescu",
      last3: "456",
      created_at: "2026-12-28T10:00:00+00:00",
      source: "site",
      stage: "new",
      phone: "069123456",
      message: "mesaj privat",
      notes: "notiță privată",
      telegram_username: "ana_p",
    };
    const view = toClientView(row);
    assert.deepEqual(view, {
      id: row.id,
      nume: "Ana P.",
      telefon: "•••456",
      data: "2026-12-28T10:00:00+00:00",
      sursa: "site",
      etapa: "new",
    });
    assert.doesNotMatch(JSON.stringify(view), /Popescu|069123|privat|ana_p/);
  });

  test("fără telefon sau cu un telefon neașteptat → null", () => {
    const base = { id: "x", name: "Ana", created_at: "d", source: "site", stage: "new" };
    assert.equal(toClientView({ ...base, last3: null }).telefon, null);
    assert.equal(toClientView({ ...base, last3: "069123456" }).telefon, null);
  });
});
