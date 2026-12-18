/*
 * Ce scriem în jurnalele serverului (Vercel Logs) despre o eroare.
 * Fără importuri: se testează direct cu Node (lib/__tests__/pure.test.ts).
 */

const MAX_LENGTH = 200;

/**
 * Textul scurt al unei erori, fără date personale ale clienților.
 * - eroare Supabase/Postgres: doar `code` și `message` (NU `details` și `hint`: la o încălcare
 *   de constrângere, Postgres pune în `details` „Failing row contains (…)” cu numele și telefonul);
 * - SyntaxError (de ex. de la JSON.parse): doar numele, mesajul conține fragmente din textul citit;
 * - alt Error: numele și mesajul.
 * Mesajul unei erori Postgres poate conține rar o valoare (de ex. un uuid greșit),
 * deci datele personale scad mult, dar nu dispar garantat.
 */
export function describeError(error: unknown): string {
  return shorten(describe(error));
}

function describe(error: unknown): string {
  if (error instanceof SyntaxError) return error.name;

  if (error !== null && typeof error === "object") {
    const { code, message } = error as { code?: unknown; message?: unknown };
    const text = typeof message === "string" ? message : "";
    if (typeof code === "string" && code !== "") return text ? `${code} ${text}` : code;
    if (error instanceof Error) return `${error.name}: ${error.message}`;
    return text || Object.prototype.toString.call(error);
  }

  return String(error);
}

function shorten(text: string): string {
  return text.length > MAX_LENGTH ? text.slice(0, MAX_LENGTH) : text;
}
