/*
 * Testele funcțiilor pure din lib/ (fără bază de date, fără rețea).
 * Rulare: node --experimental-strip-types --test lib/__tests__/
 * Modulele testate nu au importuri, ca Node să le poată încărca direct, fără Next.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { escapeHtml } from "../escape-html.ts";
import { describeError } from "../log.ts";
import { getSiteOrigin } from "../site-url.ts";
import { hasRecognitionConsent } from "../recognition-consent.ts";

describe("describeError", () => {
  test("eroare Supabase/Postgres: doar codul și mesajul", () => {
    assert.equal(describeError({ code: "23514", message: "m" }), "23514 m");
  });

  test("nu include details și hint (acolo stau valorile rândului)", () => {
    const text = describeError({
      code: "23514",
      message: "new row violates check constraint",
      details: "Failing row contains (Ana Popescu, 069123456)",
      hint: "verificați numele Ana Popescu",
    });
    assert.equal(text, "23514 new row violates check constraint");
    assert.ok(!text.includes("Ana"));
    assert.ok(!text.includes("069123456"));
  });

  test("Error obișnuit: numele și mesajul", () => {
    assert.equal(describeError(new Error("msg")), "Error: msg");
  });

  test("SyntaxError de la JSON.parse: doar numele, fără fragmentul din text", () => {
    let error: unknown;
    try {
      JSON.parse('{"nume_parinte": "Ana Popescu"');
    } catch (caught) {
      error = caught;
    }
    assert.equal(describeError(error), "SyntaxError");
  });

  test("null, undefined și șiruri lungi", () => {
    assert.equal(describeError(null), "null");
    assert.equal(describeError(undefined), "undefined");
    assert.equal(describeError("x".repeat(5000)).length, 200);
  });
});

describe("escapeHtml", () => {
  test("escapează ghilimelele și caracterele HTML", () => {
    assert.equal(escapeHtml('a"b<c&'), "a&quot;b&lt;c&amp;");
  });

  test("& se escapează primul (fără dublă escapare greșită)", () => {
    assert.equal(escapeHtml("&lt;"), "&amp;lt;");
    assert.equal(escapeHtml("<b>"), "&lt;b&gt;");
  });

  test("șir gol", () => {
    assert.equal(escapeHtml(""), "");
  });
});

describe("getSiteOrigin", () => {
  const request = new Request("https://preview-abc.vercel.app/api/cereri", { method: "POST" });

  test("fără SITE_URL: originea cererii, ca înainte", () => {
    assert.equal(getSiteOrigin(request, undefined), "https://preview-abc.vercel.app");
    assert.equal(getSiteOrigin(request, "   "), "https://preview-abc.vercel.app");
  });

  test("SITE_URL https: doar originea lui (fără cale)", () => {
    assert.equal(getSiteOrigin(request, "https://exemplu.md/cale?x=1"), "https://exemplu.md");
  });

  test("http acceptat doar pe localhost", () => {
    assert.equal(getSiteOrigin(request, "http://localhost:3000"), "http://localhost:3000");
  });

  test("valori nesigure sau greșite: originea cererii, iar avertismentul nu scrie valoarea", () => {
    const warnings: string[] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map(String).join(" "));
    };
    try {
      assert.equal(getSiteOrigin(request, "http://exemplu-secret.md"), "https://preview-abc.vercel.app");
      assert.equal(getSiteOrigin(request, "javascript:alert(1)"), "https://preview-abc.vercel.app");
      assert.equal(getSiteOrigin(request, "nu-e-url"), "https://preview-abc.vercel.app");
    } finally {
      console.warn = originalWarn;
    }
    assert.ok(warnings.length <= 1, "avertismentul apare cel mult o dată pe instanță");
    for (const warning of warnings) {
      assert.ok(!warning.includes("exemplu-secret"));
      assert.ok(!warning.includes("javascript"));
    }
  });
});

describe("hasRecognitionConsent", () => {
  test("acordul pentru exact furnizorul care primește fotografia", () => {
    assert.equal(hasRecognitionConsent("gemini", "gemini"), true);
    assert.equal(hasRecognitionConsent("claude", "claude"), true);
  });

  test("acord pentru alt furnizor, valoare greșită sau recunoaștere neconfigurată: refuz", () => {
    assert.equal(hasRecognitionConsent("claude", "gemini"), false);
    assert.equal(hasRecognitionConsent("yes", "gemini"), false);
    assert.equal(hasRecognitionConsent("gemini", null), false);
    assert.equal(hasRecognitionConsent(null, "gemini"), false);
    assert.equal(hasRecognitionConsent("", "gemini"), false);
    assert.equal(hasRecognitionConsent("on", "gemini"), false);
    assert.equal(hasRecognitionConsent("GEMINI", "gemini"), false);
    assert.equal(hasRecognitionConsent(" gemini", "gemini"), false);
    assert.equal(hasRecognitionConsent(true, "gemini"), false);
    assert.equal(hasRecognitionConsent({ name: "gemini", size: 6 }, "gemini"), false);
  });
});
