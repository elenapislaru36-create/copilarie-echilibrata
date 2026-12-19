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
import { clientIp, formSlotReply, isJsonContentType } from "../request-limit.ts";
import { loginAttemptHashes, loginSlotReply } from "../login-limit.ts";
import { adminCookieOptions } from "../supabase/cookie-options.ts";
import { imageSlotReply, requestSlotReply } from "../miniapp-limit.ts";
import { buildCsp, cspOrigin } from "../csp.ts";
import { createHmac } from "node:crypto";
import { verifyInitData } from "../telegram-webapp.ts";
import { isPromptAllowed } from "../prompt-filter.ts";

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

describe("buildCsp", () => {
  const base = { nonce: "YWJjMTIz", isDev: false, imageOrigin: "https://abc.supabase.co" };
  const directive = (csp: string, name: string) =>
    csp.split("; ").find((part) => part.startsWith(name + " ")) ?? "";

  test("directivele de bază, pe un singur rând", () => {
    const csp = buildCsp({ ...base, path: "/" });
    assert.equal(directive(csp, "default-src"), "default-src 'self'");
    assert.equal(
      directive(csp, "script-src"),
      "script-src 'self' 'nonce-YWJjMTIz' 'strict-dynamic' https://telegram.org",
    );
    assert.equal(directive(csp, "style-src"), "style-src 'self' 'unsafe-inline'");
    assert.equal(directive(csp, "img-src"), "img-src 'self' blob: data: https://abc.supabase.co");
    assert.equal(directive(csp, "connect-src"), "connect-src 'self'");
    assert.equal(directive(csp, "object-src"), "object-src 'none'");
    assert.equal(directive(csp, "base-uri"), "base-uri 'self'");
    assert.equal(directive(csp, "form-action"), "form-action 'self'");
    assert.ok(!csp.includes("\n") && !csp.includes(";;"));
  });

  test("doar /tg și /tg/… pot fi încadrate de Telegram Web", () => {
    for (const path of ["/tg", "/tg/", "/tg/x"]) {
      assert.equal(
        directive(buildCsp({ ...base, path }), "frame-ancestors"),
        "frame-ancestors 'self' https://web.telegram.org",
        path,
      );
    }
    for (const path of ["/", "/admin", "/admin/login", "/tgx", "/tgx/a", "/x/tg"]) {
      assert.equal(directive(buildCsp({ ...base, path }), "frame-ancestors"), "frame-ancestors 'none'", path);
    }
  });

  test("unsafe-eval și ws: doar în dev", () => {
    const prod = buildCsp({ ...base, path: "/" });
    assert.ok(!prod.includes("'unsafe-eval'") && !prod.includes("ws:"));
    const dev = buildCsp({ ...base, path: "/", isDev: true });
    assert.ok(directive(dev, "script-src").includes("'unsafe-eval'"));
    assert.ok(directive(dev, "connect-src").includes("ws:"));
  });

  test("fără originea imaginilor → img-src fără Supabase", () => {
    assert.equal(directive(buildCsp({ ...base, path: "/", imageOrigin: null }), "img-src"), "img-src 'self' blob: data:");
  });

  test("nonce invalid → excepție", () => {
    for (const nonce of ["", "a;b", "x' 'unsafe-inline", "a b", "a\nb"]) {
      assert.throws(() => buildCsp({ ...base, path: "/", nonce }), JSON.stringify(nonce));
    }
    const real = btoa(crypto.randomUUID());
    assert.ok(buildCsp({ ...base, path: "/", nonce: real }).includes(`'nonce-${real}'`));
  });
});

describe("cspOrigin", () => {
  test("doar originea unui URL https sau localhost", () => {
    assert.equal(cspOrigin("https://abc.supabase.co/rest/v1?x=1"), "https://abc.supabase.co");
    assert.equal(cspOrigin("http://localhost:54321"), "http://localhost:54321");
    assert.equal(cspOrigin("http://127.0.0.1:54321/"), "http://127.0.0.1:54321");
  });

  test("orice altceva → null", () => {
    for (const value of [undefined, "", "nu e url", "javascript:alert(1)", "ftp://abc.supabase.co", "http://abc.supabase.co"]) {
      assert.equal(cspOrigin(value), null, String(value));
    }
  });
});

describe("verifyInitData", () => {
  const TOKEN = "123456:TEST-token-only-for-tests";
  const NOW = 1_800_000_000_000; // ms
  const nowSec = NOW / 1000;
  const user = JSON.stringify({ id: 42, first_name: "Ana", last_name: "Pentest", username: "ana" });

  // Semnează câmpurile după algoritmul Telegram, cu un token de test.
  function signed(fields: Record<string, string>, token = TOKEN): string {
    const check = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort().join("\n");
    const secret = createHmac("sha256", "WebAppData").update(token).digest();
    const hash = createHmac("sha256", secret).update(check).digest("hex");
    return new URLSearchParams({ ...fields, hash }).toString();
  }
  const at = (authDate: number | string) => signed({ auth_date: String(authDate), user });

  test("acceptă initData proaspăt și întoarce utilizatorul", () => {
    assert.deepEqual(verifyInitData(at(nowSec), TOKEN, NOW), {
      id: 42,
      firstName: "Ana",
      lastName: "Pentest",
      username: "ana",
    });
  });

  test("vechimea: cel mult o oră", () => {
    assert.ok(verifyInitData(at(nowSec - 59 * 60), TOKEN, NOW));
    assert.ok(verifyInitData(at(nowSec - 3600), TOKEN, NOW));
    assert.equal(verifyInitData(at(nowSec - 3601), TOKEN, NOW), null);
    assert.equal(verifyInitData(at(nowSec - 61 * 60), TOKEN, NOW), null);
  });

  test("data din viitor: cel mult 60 s", () => {
    assert.ok(verifyInitData(at(nowSec + 30), TOKEN, NOW));
    assert.ok(verifyInitData(at(nowSec + 60), TOKEN, NOW));
    assert.equal(verifyInitData(at(nowSec + 61), TOKEN, NOW), null);
    assert.equal(verifyInitData(at(nowSec + 120), TOKEN, NOW), null);
  });

  test("semnătură greșită sau date invalide → null", () => {
    assert.equal(verifyInitData(signed({ auth_date: String(nowSec), user }, "999:other"), TOKEN, NOW), null);
    assert.equal(verifyInitData(signed({ user }), TOKEN, NOW), null);
    assert.equal(verifyInitData(at("abc"), TOKEN, NOW), null);
    assert.equal(verifyInitData(signed({ auth_date: String(nowSec) }), TOKEN, NOW), null);
    assert.equal(verifyInitData("", TOKEN, NOW), null);
    assert.equal(verifyInitData("a".repeat(4097), TOKEN, NOW), null);
    assert.equal(verifyInitData(undefined, TOKEN, NOW), null);
  });
});

describe("isPromptAllowed", () => {
  test("descrierile obișnuite trec", () => {
    for (const text of [
      "un arici care citește o carte sub un măr",
      "дракон в замке",
      "a castle with a friendly dragon",
      "Sânziana dansează în pădure",
      "o pisică pe o sanie, iarna",
      "classic teddy bear picnic",
      "un sextant vechi pe corabie",
      "Crimeea pe hartă",
      "bomboane și o pușculiță",
      "un kilogram de mere",
      "кровать и подушка",
      "ножницы и бумага",
      "убирать игрушки",
      "пытливый котёнок",
      "a heroine princess",
      "trenulețul pornește la drum",
      "puștii se joacă în curte",
      "героиня сказки",
      "a nudge from a friendly cat",
      "un pirat bun pe o corabie cu tun de confetti",
      "o fetiță la sport, la înot",
      "",
    ]) {
      assert.equal(isPromptAllowed(text), true, text);
    }
  });

  test("conținutul nepotrivit e respins (RO / RU / EN)", () => {
    for (const text of [
      "un monstru plin de sânge",
      "copil cu un pistol",
      "o femeie nudă",
      "un băiat care fumează droguri",
      "кровь на снегу",
      "мальчик с пистолетом",
      "голая девушка",
      "a zombie covered in blood",
      "kid with a gun",
      "naked people",
      "a scene of murder",
      "o crimă în pădure",
      "ce înseamnă sex",
      "пытки в подвале",
      "убийца с ножом",
      "porno",
      "o fată nudă",
      "nudity",
      "героин в шприце",
    ]) {
      assert.equal(isPromptAllowed(text), false, text);
    }
  });

  test("ocolirile simple sunt prinse", () => {
    for (const text of ["SÂNGE peste tot", "sange", "s.a.n.g.e", "b l o o d", "bloooood", "кровь", "КРОВЬ", "ёжик с ножом", "g-u-n"]) {
      assert.equal(isPromptAllowed(text), false, text);
    }
  });

  test("două cuvinte nevinovate lipite nu formează un cuvânt interzis", () => {
    // „a gun” ar fi „agun” dacă s-ar lipi tot; separatorii se scot doar între litere izolate.
    assert.equal(isPromptAllowed("o casă la mare"), true);
    assert.equal(isPromptAllowed("bun venit"), true);
  });
});

describe("formSlotReply", () => {
  test("ok → null; limitele → 429; prima atingere a plafonului → alertă", () => {
    assert.equal(formSlotReply("ok"), null);
    assert.deepEqual(formSlotReply("visitor"), { status: 429, error: "rate_limited", alert: false });
    assert.deepEqual(formSlotReply("global"), { status: 429, error: "rate_limited_global", alert: false });
    assert.deepEqual(formSlotReply("global_alert"), { status: 429, error: "rate_limited_global", alert: true });
  });

  test("orice altceva → 503 (fail-closed)", () => {
    for (const value of [null, undefined, [], {}, "zzz", "OK", 1]) {
      assert.deepEqual(formSlotReply(value), { status: 503, error: "server", alert: false }, JSON.stringify(value));
    }
  });
});

describe("loginAttemptHashes", () => {
  const SECRET = "secret-de-test";
  const HEX64 = /^[0-9a-f]{64}$/;

  test("trei amprente hex de 64, fără IP sau email în clar", () => {
    const h = loginAttemptHashes(SECRET, "203.0.113.7", "admin@exemplu.md");
    for (const value of [h.ip, h.pair, h.email]) {
      assert.match(value, HEX64);
      assert.ok(!value.includes("203.0.113.7") && !value.includes("admin"));
    }
    assert.equal(new Set([h.ip, h.pair, h.email]).size, 3);
  });

  test("emailul se normalizează (spații, majuscule)", () => {
    assert.deepEqual(
      loginAttemptHashes(SECRET, "203.0.113.7", "  Admin@Exemplu.MD "),
      loginAttemptHashes(SECRET, "203.0.113.7", "admin@exemplu.md"),
    );
  });

  test("alt IP → alt ip și pair, același email; alt email sau alt secret → altele", () => {
    const a = loginAttemptHashes(SECRET, "203.0.113.7", "admin@exemplu.md");
    const b = loginAttemptHashes(SECRET, "198.51.100.2", "admin@exemplu.md");
    assert.notEqual(a.ip, b.ip);
    assert.notEqual(a.pair, b.pair);
    assert.equal(a.email, b.email);
    const c = loginAttemptHashes(SECRET, "203.0.113.7", "altcineva@exemplu.md");
    assert.equal(a.ip, c.ip);
    assert.notEqual(a.pair, c.pair);
    assert.notEqual(a.email, c.email);
    const d = loginAttemptHashes("alt-secret", "203.0.113.7", "admin@exemplu.md");
    assert.notEqual(a.ip, d.ip);
    assert.notEqual(a.email, d.email);
  });
});

describe("loginSlotReply", () => {
  test("ok / limited; orice altceva → error (fail-closed)", () => {
    assert.equal(loginSlotReply("ok"), "ok");
    assert.equal(loginSlotReply("limited"), "limited");
    for (const value of [null, undefined, [], {}, "zzz", "LIMITED", "OK"]) {
      assert.equal(loginSlotReply(value), "error", JSON.stringify(value));
    }
  });
});

describe("adminCookieOptions", () => {
  test("cookie scris → 7 zile, HttpOnly, Lax, path /", () => {
    const out = adminCookieOptions({ path: "/", sameSite: "lax", httpOnly: false, maxAge: 400 * 24 * 60 * 60 }, true);
    assert.equal(out.maxAge, 7 * 24 * 60 * 60);
    assert.equal(out.httpOnly, true);
    assert.equal(out.sameSite, "lax");
    assert.equal(out.path, "/");
    assert.equal(out.secure, true);
  });

  test("ștergerea (maxAge 0) rămâne ștergere", () => {
    const out = adminCookieOptions({ path: "/", maxAge: 0 }, false);
    assert.equal(out.maxAge, 0);
    assert.equal(out.httpOnly, true);
    assert.equal(out.secure, false);
  });

  test("fără opțiuni → tot 7 zile și HttpOnly", () => {
    const out = adminCookieOptions(undefined, true);
    assert.equal(out.maxAge, 7 * 24 * 60 * 60);
    assert.equal(out.httpOnly, true);
  });
});
