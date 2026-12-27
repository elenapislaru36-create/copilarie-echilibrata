/*
 * Regulile MCP-ului de creative: funcții fără rețea și fără fișiere, ca să poată fi testate.
 * Le folosește scripts/mcp-creative.mjs.
 */

const NAME = /^[a-z0-9-]{1,40}$/;
/** Nume pe care Windows le păstrează pentru dispozitive; un fișier „con.jpg” nu se poate crea normal. */
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/;

/** Numele fișierului, fără extensie: așa nu se poate ieși din dosarul „creative”. */
export function isValidName(name) {
  return typeof name === "string" && !name.endsWith("\n") && NAME.test(name) && !WINDOWS_RESERVED.test(name);
}

const BUSY = [402, 429, 503];

/** Secundele de așteptat când serviciul e ocupat; null dacă reîncercarea nu ajută. */
export function retryDelay(status, retryAfter) {
  if (!BUSY.includes(status)) return null;
  const seconds = Number(retryAfter);
  if (!Number.isFinite(seconds) || seconds <= 0) return 10;
  return Math.min(Math.ceil(seconds) + 1, 60);
}

/** Cât poate dura o chemare a uneltei, în secunde. */
export const TOTAL_SECONDS = 55;
/** Timpul lăsat pentru desenarea imaginii, după așteptare. */
const DRAWING_SECONDS = 8;

export function fitsBudget(waitSeconds, elapsedSeconds) {
  return elapsedSeconds + waitSeconds + DRAWING_SECONDS <= TOTAL_SECONDS;
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MIN_BYTES = 1024;
export const MAX_BYTES = 4 * 1024 * 1024;

export function checkImage(contentType, size) {
  const type = (contentType ?? "").split(";")[0].trim().toLowerCase();
  return IMAGE_TYPES.includes(type) && size >= MIN_BYTES && size <= MAX_BYTES;
}

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Textul ajunge într-un format cu etichete (Pango), deci semnele speciale se scriu ca entități. */
export function escapeMarkup(text) {
  return text.replace(/[&<>"']/g, (sign) => ENTITIES[sign]);
}

/** Mărimile în pixeli. Ilustrația stă sus, pe toată lățimea; textul stă dedesubt.
 * `stacked`: adresa site-ului stă sub nume, nu lângă el. */
const LAYOUTS = new Map([
  ["1:1", { width: 1080, height: 1080, imageHeight: 680, padding: 60, top: 34, title: 50, text: 30, gap: 32, brand: 28, stacked: false }],
  ["9:16", { width: 1080, height: 1920, imageHeight: 1080, padding: 80, top: 90, title: 84, text: 46, gap: 56, brand: 44, stacked: true }],
]);

export const FORMATS = [...LAYOUTS.keys()];

export function layout(format) {
  const found = LAYOUTS.get(format);
  if (!found) throw new Error(`Format necunoscut. Se poate: ${FORMATS.join(", ")}.`);
  return found;
}
