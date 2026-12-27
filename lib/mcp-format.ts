/*
 * Ce primește Claude din CRM și ce are voie să caute (serverul MCP, lib/mcp-server.ts).
 * Doar funcții pure, testate direct cu Node (lib/__tests__/mcp.test.ts).
 */
import { SITE_TIME_ZONE } from "./datetime.ts";

/* ───────────── Datele clientului ───────────── */

const NO_NAME = "Fără nume";
const FIRST_NAME_MAX = 30;

/** „Ana Popescu” → „Ana P.”. Trec doar litere și cratimă: numele din Telegram e text liber. */
export function shortName(name: string): string {
  const words = name.normalize("NFC").trim().split(/\s+/);
  const first = (/^[\p{L}-]+/u.exec(words[0])?.[0] ?? "").replace(/^-+|-+$/g, "").slice(0, FIRST_NAME_MAX);
  if (!first) return NO_NAME;
  const initial = words.length > 1 ? /^\p{L}/u.exec(words[words.length - 1])?.[0] : undefined;
  return initial ? `${first} ${initial.toLocaleUpperCase("ro")}.` : first;
}

/** Rândul întors de funcțiile mcp_* din bază (supabase/mcp.sql). */
export interface McpClientRow {
  id: string;
  name: string;
  last3: string | null;
  created_at: string;
  source: string;
  stage: string;
}

export interface McpClientView {
  id: string;
  nume: string;
  telefon: string | null;
  data: string;
  sursa: string;
  etapa: string;
}

/** Câmpurile sunt enumerate una câte una: orice coloană nouă rămâne ascunsă până e adăugată aici. */
export function toClientView(row: McpClientRow): McpClientView {
  return {
    id: row.id,
    nume: shortName(row.name),
    telefon: row.last3 && /^\d{3}$/.test(row.last3) ? `•••${row.last3}` : null,
    data: row.created_at,
    sursa: row.source,
    etapa: row.stage,
  };
}

/* ───────────── Căutarea ───────────── */

const MAX_WORDS = 4;

/**
 * Cuvinte întregi din nume sau exact ultimele 3 cifre ale telefonului; altfel null.
 * Fragmentele de telefon și numărul complet se refuză, ca să nu poată fi ghicit cifră cu cifră.
 */
export function searchQuery(text: string): { words: string[]; last3: string | null } | null {
  const query = text.normalize("NFC").trim();
  const last3 = /^•*(\d{3})$/.exec(query)?.[1];
  if (last3) return { words: [], last3 };

  // „Ana P.”, cum apare în răspunsuri: inițiala nu e un cuvânt întreg, deci nu se caută.
  const words = query.split(/[\s-]+/).filter((word) => word && !/^\p{L}\.?$/u.test(word));
  if (words.length === 0 || words.length > MAX_WORDS) return null;
  return words.every((word) => /^\p{L}{2,}$/u.test(word)) ? { words, last3: null } : null;
}

/* ───────────── Perioada ───────────── */

export const PERIODS = ["azi", "ieri", "7_zile", "30_zile", "luna_curenta"] as const;
export type Period = (typeof PERIODS)[number];

export interface PeriodInput {
  perioada?: Period;
  de_la?: string;
  pana_la?: string;
}

export interface PeriodRange {
  from: Date;
  /** Nu e inclus: miezul nopții de după ultima zi. */
  to: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const zoneParts = new Intl.DateTimeFormat("en-US", {
  timeZone: SITE_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
});

/** Ora afișată la Chișinău, scrisă ca și cum ar fi UTC (ca să putem face calcule cu zile). */
function zoneClock(instant: number): number {
  const part: Record<string, number> = {};
  for (const { type, value } of zoneParts.formatToParts(instant)) part[type] = Number(value);
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second);
}

/** Miezul nopții la Chișinău pentru ziua dată (ca UTC), ținând cont de ora de vară. */
function zoneMidnight(day: number): Date {
  const guess = day - (zoneClock(day) - day);
  return new Date(day - (zoneClock(guess) - guess));
}

/** „2026-03-29” → ziua ca UTC; null dacă ziua nu există. */
function parseDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const day = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(day) || new Date(day).toISOString().slice(0, 10) !== value ? null : day;
}

/** O perioadă cu nume SAU două date (ambele incluse), pe ora Chișinăului; altfel null. */
export function periodRange(input: PeriodInput, now: Date): PeriodRange | null {
  const { perioada, de_la, pana_la } = input;
  const range = (first: number, last: number) => ({ from: zoneMidnight(first), to: zoneMidnight(last + DAY_MS) });

  if (de_la !== undefined || pana_la !== undefined) {
    if (perioada !== undefined || de_la === undefined || pana_la === undefined) return null;
    const first = parseDay(de_la);
    const last = parseDay(pana_la);
    return first === null || last === null || first > last ? null : range(first, last);
  }

  const clock = zoneClock(now.getTime());
  const today = clock - (clock % DAY_MS);
  switch (perioada) {
    case "azi":
      return range(today, today);
    case "ieri":
      return range(today - DAY_MS, today - DAY_MS);
    case "7_zile":
      return range(today - 6 * DAY_MS, today);
    case "30_zile":
      return range(today - 29 * DAY_MS, today);
    case "luna_curenta":
      return range(today - (new Date(today).getUTCDate() - 1) * DAY_MS, today);
    default:
      return null;
  }
}
