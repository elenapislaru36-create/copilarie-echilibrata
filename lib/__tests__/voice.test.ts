/*
 * Testele regulilor pentru asistentul vocal (fără bază de date, fără rețea).
 * Rulare: node --experimental-strip-types --test lib/__tests__/
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildCsp } from "../csp.ts";
import { VOICE_SECTIONS, readVoiceRequest, voiceReply, voiceSection } from "../voice.ts";

describe("voiceSection", () => {
  test("acceptă doar id-urile din listă", () => {
    assert.deepEqual(
      [...VOICE_SECTIONS],
      ["servicii", "varsta", "piloni", "principii", "etape", "rutina", "intrebari", "cerere", "surse"],
    );
    for (const id of VOICE_SECTIONS) assert.equal(voiceSection(id), id);
  });

  test("orice altceva → null", () => {
    for (const value of ["__proto__", "constructor", "toString", "galerie", "", "#cerere", "Cerere", 3, null, undefined, {}, ["cerere"]]) {
      assert.equal(voiceSection(value), null, String(value));
    }
  });
});

describe("readVoiceRequest", () => {
  const good = {
    nume: "  Ana   Popescu ",
    telefon: "+373 69 123 456",
    rezumat: "Copil de 6 ani, adoarme greu.",
    conversation_id: "conv_1801kp8qtb2begztn7zyf446v4jk",
  };
  const problem = (body: unknown) => {
    const result = readVoiceRequest(body);
    return result.ok ? null : result.problem;
  };

  test("cererea bună, cu spațiile curățate", () => {
    assert.deepEqual(readVoiceRequest(good), {
      ok: true,
      input: { name: "Ana Popescu", phone: "+373 69 123 456", comment: "Copil de 6 ani, adoarme greu." },
      conversationId: good.conversation_id,
    });
  });

  test("corp care nu e obiect → invalid", () => {
    for (const body of [null, undefined, "text", 5, [], [good]]) assert.equal(problem(body), "body");
  });

  test("respinge numele, telefonul și rezumatul greșite", () => {
    for (const nume of [undefined, 5, "", "A", "Ana 2"]) assert.equal(problem({ ...good, nume }), "name", String(nume));
    for (const telefon of [undefined, 69123456, "", "1234567", "1".repeat(16), "șase nouă", "069abc456"]) {
      assert.equal(problem({ ...good, telefon }), "phone", String(telefon));
    }
    for (const rezumat of [undefined, "", "da", "x".repeat(1001)]) assert.equal(problem({ ...good, rezumat }), "comment");
    assert.equal(problem({ ...good, telefon: "12345678" }), null);
  });

  test("respinge conversation_id greșit", () => {
    for (const id of [undefined, 5, "", "a".repeat(7), "a".repeat(81), "conv 12345", "conv/12345", "conv_12345\n"]) {
      assert.equal(problem({ ...good, conversation_id: id }), "body", String(id));
    }
    for (const id of ["a".repeat(8), "a".repeat(80)]) assert.equal(problem({ ...good, conversation_id: id }), null);
  });
});

describe("voiceReply", () => {
  const id = "3f2b8a10-0000-4000-8000-000000000001";

  test("client nou → salvat, cu notificare", () => {
    const reply = voiceReply({ result: "created", id, created_at: "2026-12-27T10:00:00Z" });
    assert.equal(reply.status, 200);
    assert.equal(reply.body.ok, true);
    assert.deepEqual(reply.created, { id, createdAt: "2026-12-27T10:00:00Z" });
  });

  test("aceeași convorbire → fără notificare, spune că datele nu s-au schimbat", () => {
    const reply = voiceReply({ result: "duplicate", id });
    assert.equal(reply.status, 200);
    assert.equal(reply.body.ok, true);
    assert.match(reply.body.mesaj, /nu s-au schimbat/);
    assert.equal(reply.created, null);
  });

  test("limita → 200 cu ok: false, ca agentul să citească mesajul", () => {
    const reply = voiceReply({ result: "limit" });
    assert.equal(reply.status, 200);
    assert.equal(reply.body.ok, false);
    assert.equal(reply.created, null);
  });

  test("răspuns necunoscut de la bază → 503, niciodată „salvat”", () => {
    for (const data of [null, undefined, {}, [], "created", { result: "ok" }, { result: "created" }, { result: "created", id: 5, created_at: "x" }]) {
      const reply = voiceReply(data);
      assert.equal(reply.status, 503, JSON.stringify(data));
      assert.equal(reply.body.ok, false);
      assert.equal(reply.created, null);
    }
  });
});

describe("buildCsp cu asistentul vocal", () => {
  const base = { nonce: "YWJjMTIz", isDev: false, imageOrigin: null };
  const connect = (options: { path: string; voice?: boolean; isDev?: boolean }) =>
    buildCsp({ ...base, ...options })
      .split("; ")
      .find((part) => part.startsWith("connect-src "));

  test("pe / cu voice apare doar wss://api.elevenlabs.io", () => {
    assert.equal(connect({ path: "/", voice: true }), "connect-src 'self' wss://api.elevenlabs.io");
    assert.equal(connect({ path: "/", voice: true, isDev: true }), "connect-src 'self' ws: wss://api.elevenlabs.io");
  });

  test("pe alte pagini sau fără voice, nimic în plus", () => {
    for (const path of ["/tg", "/admin", "/admin/login", "/alta", "//"]) {
      assert.equal(connect({ path, voice: true }), "connect-src 'self'", path);
    }
    assert.equal(connect({ path: "/", voice: false }), "connect-src 'self'");
    assert.equal(connect({ path: "/" }), "connect-src 'self'");
  });
});
