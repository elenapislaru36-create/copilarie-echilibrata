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
import { clientIp, isJsonContentType } from "../request-limit.ts";
import { imageSlotReply, requestSlotReply } from "../miniapp-limit.ts";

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

describe("clientIp", () => {
  const ip = (headers: Record<string, string>) => clientIp(new Headers(headers));

  test("un singur IP în x-forwarded-for", () => {
    assert.equal(ip({ "x-forwarded-for": "1.2.3.4" }), "1.2.3.4");
  });

  test("o listă: se ia primul element, fără spații", () => {
    assert.equal(ip({ "x-forwarded-for": " 1.2.3.4 , 5.6.7.8" }), "1.2.3.4");
  });

  test("fără x-forwarded-for: x-real-ip", () => {
    assert.equal(ip({ "x-real-ip": "9.8.7.6" }), "9.8.7.6");
  });

  test("x-forwarded-for gol: x-real-ip", () => {
    assert.equal(ip({ "x-forwarded-for": " ", "x-real-ip": "9.8.7.6" }), "9.8.7.6");
  });

  test("fără niciun antet: găleata comună „unknown”", () => {
    assert.equal(ip({}), "unknown");
  });

  test("valoare foarte lungă: se taie la 100 de caractere", () => {
    assert.equal(ip({ "x-forwarded-for": "a".repeat(300) }).length, 100);
  });

  test("IPv6 din același /64 dă aceeași cheie", () => {
    const a = ip({ "x-forwarded-for": "2001:db8:1:2:aaaa::1" });
    const b = ip({ "x-forwarded-for": "2001:db8:1:2:bbbb::9" });
    assert.equal(a, "2001:db8:1:2::/64");
    assert.equal(b, a);
  });

  test("IPv6 scris diferit (zerouri, majuscule) dă aceeași cheie", () => {
    assert.equal(ip({ "x-forwarded-for": "2001:0DB8:0001:0002::5" }), "2001:db8:1:2::/64");
  });

  test("IPv6 din /64 diferite dau chei diferite", () => {
    assert.notEqual(
      ip({ "x-forwarded-for": "2001:db8:1:2::1" }),
      ip({ "x-forwarded-for": "2001:db8:1:3::1" }),
    );
  });

  test("::1 se extinde corect", () => {
    assert.equal(ip({ "x-forwarded-for": "::1" }), "0:0:0:0::/64");
  });

  test("IPv4 scris ca IPv6 (::ffff:) rămâne IPv4", () => {
    assert.equal(ip({ "x-forwarded-for": "::ffff:1.2.3.4" }), "1.2.3.4");
  });

  test("IPv4 rămâne neschimbat", () => {
    assert.equal(ip({ "x-real-ip": "203.0.113.7" }), "203.0.113.7");
  });
});

describe("isJsonContentType", () => {
  test("application/json, cu sau fără charset, orice majuscule", () => {
    assert.equal(isJsonContentType("application/json"), true);
    assert.equal(isJsonContentType("application/json; charset=utf-8"), true);
    assert.equal(isJsonContentType("Application/JSON"), true);
    assert.equal(isJsonContentType("APPLICATION/JSON; charset=utf-8"), true);
  });

  test("restul tipurilor sunt respinse", () => {
    for (const value of [
      null,
      "",
      "text/plain",
      "multipart/form-data; boundary=x",
      "application/x-www-form-urlencoded",
      "application/jsonx",
      "application/json-patch+json",
    ]) {
      assert.equal(isJsonContentType(value), false, String(value));
    }
  });
});

describe("requestSlotReply", () => {
  test("ok → null (cererea poate fi salvată)", () => {
    assert.equal(requestSlotReply({ result: "ok", slot_id: null }), null);
  });

  test("limitele → 429 cu eroarea potrivită", () => {
    assert.deepEqual(requestSlotReply({ result: "too_soon" }), { status: 429, error: "too_soon" });
    assert.deepEqual(requestSlotReply({ result: "daily_limit" }), { status: 429, error: "daily_limit" });
    assert.deepEqual(requestSlotReply({ result: "global_limit" }), { status: 429, error: "global_limit" });
  });

  test("orice altă formă → 503 (fail-closed)", () => {
    for (const data of [null, undefined, [], [{ result: "ok" }], "ok", {}, { result: "zzz" }, { result: 1 }, { result: "busy" }]) {
      assert.deepEqual(requestSlotReply(data), { status: 503, error: "server" }, JSON.stringify(data));
    }
  });
});

describe("imageSlotReply", () => {
  test("ok cu slot_id → rezervarea", () => {
    assert.deepEqual(imageSlotReply({ result: "ok", slot_id: 7 }), { ok: true, slotId: 7 });
  });

  test("limitele → 429 cu eroarea potrivită", () => {
    for (const error of ["busy", "daily_limit", "attempts", "global_limit"] as const) {
      assert.deepEqual(imageSlotReply({ result: error, slot_id: null }), { ok: false, status: 429, error });
    }
  });

  test("ok fără slot_id valid → 503", () => {
    for (const slot of [undefined, 0, -1, 1.5, "7", null, Number.MAX_SAFE_INTEGER + 2]) {
      assert.deepEqual(
        imageSlotReply({ result: "ok", slot_id: slot }),
        { ok: false, status: 503, error: "server" },
        String(slot),
      );
    }
  });

  test("orice altă formă → 503 (fail-closed)", () => {
    for (const data of [null, [], [{ result: "ok", slot_id: 7 }], "ok", {}, { result: "zzz" }, { result: "too_soon" }]) {
      assert.deepEqual(imageSlotReply(data), { ok: false, status: 503, error: "server" }, JSON.stringify(data));
    }
  });
});
