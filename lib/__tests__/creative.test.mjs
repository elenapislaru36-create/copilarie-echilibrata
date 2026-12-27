/*
 * Teste pentru regulile MCP-ului de creative (scripts/creative/reguli.mjs).
 * Rulare: node --experimental-strip-types --test lib/__tests__/
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkImage,
  escapeMarkup,
  fitsBudget,
  isValidName,
  layout,
  retryDelay,
} from "../../scripts/creative/reguli.mjs";

test("isValidName acceptă doar nume simple", () => {
  for (const name of ["somn", "somn-2", "consiliu", "a".repeat(40)]) assert.equal(isValidName(name), true, name);
});

test("isValidName refuză căi, litere mari, extensii și lungimi greșite", () => {
  const bad = ["", "a".repeat(41), "../x", "a/b", "a\\b", "C:x", "Somn", "a.jpg", "a b", "somn\n", undefined, 5];
  for (const name of bad) assert.equal(isValidName(name), false, String(name));
});

test("isValidName refuză numele rezervate de Windows", () => {
  for (const name of ["con", "prn", "aux", "nul", "com1", "lpt9"]) assert.equal(isValidName(name), false, name);
});

test("retryDelay: cât așteptăm când serviciul e ocupat", () => {
  for (const status of [402, 429, 503]) assert.equal(retryDelay(status, "44"), 45);
  assert.equal(retryDelay(402, null), 10);
  assert.equal(retryDelay(402, "Sun, 27 Dec 2026 14:00:00 GMT"), 10);
  assert.equal(retryDelay(402, "-5"), 10);
  assert.equal(retryDelay(503, "600"), 60);
  for (const status of [200, 400, 500]) assert.equal(retryDelay(status, "44"), null);
});

test("fitsBudget: așteptarea încape doar dacă rămâne timp și pentru imagine", () => {
  assert.equal(fitsBudget(45, 0), true);
  assert.equal(fitsBudget(47, 0), true);
  assert.equal(fitsBudget(48, 0), false);
  assert.equal(fitsBudget(10, 40), false);
});

test("checkImage: doar imagini adevărate, de mărime normală", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp", "image/jpeg; charset=binary"]) {
    assert.equal(checkImage(type, 50_000), true, type);
  }
  assert.equal(checkImage("text/html", 50_000), false);
  assert.equal(checkImage(null, 50_000), false);
  assert.equal(checkImage("image/jpeg", 1023), false);
  assert.equal(checkImage("image/jpeg", 1024), true);
  assert.equal(checkImage("image/jpeg", 4 * 1024 * 1024), true);
  assert.equal(checkImage("image/jpeg", 4 * 1024 * 1024 + 1), false);
});

test("escapeMarkup: semnele speciale nu strică textul", () => {
  assert.equal(escapeMarkup(`<b>"A" & 'B'</b>`), "&lt;b&gt;&quot;A&quot; &amp; &#39;B&#39;&lt;/b&gt;");
  assert.equal(escapeMarkup("&lt;"), "&amp;lt;");
  assert.equal(escapeMarkup("ăâîșț ĂÂÎȘȚ"), "ăâîșț ĂÂÎȘȚ");
});

test("layout: mărimile celor două formate", () => {
  assert.deepEqual([layout("1:1").width, layout("1:1").height], [1080, 1080]);
  assert.deepEqual([layout("9:16").width, layout("9:16").height], [1080, 1920]);
  for (const format of ["4:5", "", undefined, "toString"]) assert.throws(() => layout(format), /format/i);
});
