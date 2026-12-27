/*
 * Facturile (conturile de plată): sume, poziții, numere, rezultatul trimiterii.
 * Doar funcții pure, folosite și în browser, și pe server; testate direct cu Node (lib/__tests__/invoices.test.ts).
 * Tabelele și funcțiile din bază: supabase/facturi.sql. Limitele de aici sunt aceleași ca acolo: se schimbă împreună.
 */
import { UUID_PATTERN } from "./crm.ts";

export const INVOICE_BUCKET = "facturi";
export const INVOICE_ITEMS_MAX = 10;
export const INVOICE_QTY_MAX = 100;
export const INVOICE_DUE_DAYS_MAX = 90;
export const INVOICE_DUE_DAYS_DEFAULT = 7;
export const SERVICE_NAME_MIN = 2;
export const SERVICE_NAME_MAX = 120;
/** 1 000 000 de lei, în bani */
export const PRICE_MAX_BANI = 100_000_000;

/** Lungimea maximă a câmpurilor emitentului. */
export const ISSUER_LIMITS = { name: 120, idno: 20, address: 160, bank: 120, iban: 40 } as const;
export type IssuerField = keyof typeof ISSUER_LIMITS;
export const ISSUER_FIELDS = Object.keys(ISSUER_LIMITS) as IssuerField[];

export interface ServiceRow {
  id: string;
  name: string;
  price_bani: number;
  active: boolean;
}

export type InvoiceIssuer = Record<IssuerField, string> & { is_demo: boolean };

export interface InvoiceItem {
  service_id: string;
  name: string;
  qty: number;
  price_bani: number;
  total_bani: number;
}

export interface InvoiceRow {
  id: string;
  number: number;
  client_id: string;
  client_name: string;
  issuer: InvoiceIssuer;
  items: InvoiceItem[];
  total_bani: number;
  /** AAAA-LL-ZZ */
  issued_on: string;
  due_on: string;
  status: "unpaid" | "paid";
  sending_at: string | null;
  sent_at: string | null;
  /** O încercare mai veche al cărei rezultat nu se știe */
  uncertain_at: string | null;
}

/** „1 500,50” → 150050. Se citește ca text, nu ca număr cu virgulă, ca „0,29” să nu devină 28. */
export function parsePriceToBani(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(value.replace(/\s/g, ""));
  if (!match) return null;
  const bani = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return bani >= 1 && bani <= PRICE_MAX_BANI ? bani : null;
}

/** 150050 → „1 500,50 lei”, cu spații neîntrerupte, ca suma să nu se rupă pe două rânduri. */
export function formatLei(bani: number): string {
  const lei = String(Math.floor(bani / 100)).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
  return `${lei},${String(bani % 100).padStart(2, "0")}\u00a0lei`;
}

/** 1 → „CE-0001” */
export function invoiceNumber(number: number): string {
  return `CE-${String(number).padStart(4, "0")}`;
}

/** „2026-12-31” → „31.12.2026”, fără Date, ca fusul orar să nu schimbe ziua. */
export function formatDay(day: string): string {
  return day.split("-").reverse().join(".");
}

/**
 * Numele clientului pe PDF. În Telegram numele e text liber: emoji și scrierile pe care fontul
 * nu le are ar apărea ca pătrățele goale, deci se scot.
 */
export function printableName(name: string): string {
  const text = name
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\u0300-\u036f\x20-\x7e\u2010-\u2019\u201c-\u201e]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return text || "Client";
}

/** Pozițiile cerute de formular: doar serviciul și cantitatea. Numele și prețul le pune baza de date. */
export function parseInvoiceItems(value: unknown): { service_id: string; qty: number }[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > INVOICE_ITEMS_MAX) return null;
  const items: { service_id: string; qty: number }[] = [];
  const seen = new Set<string>();
  for (const entry of value as unknown[]) {
    if (!entry || typeof entry !== "object") return null;
    const { service_id, qty } = entry as { service_id?: unknown; qty?: unknown };
    if (typeof service_id !== "string" || !UUID_PATTERN.test(service_id)) return null;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > INVOICE_QTY_MAX) return null;
    const id = service_id.toLowerCase();
    if (seen.has(id)) return null;
    seen.add(id);
    items.push({ service_id: id, qty });
  }
  return items;
}

/**
 * Ce s-a întâmplat cu trimiterea. `null` = niciun răspuns (timp expirat, conexiune căzută).
 * „refused” = Telegram nu poate scrie acestui client; „failed” = altă eroare clară (token, prea multe mesaje).
 * În ambele cazuri fișierul nu a ajuns. Orice altceva e „unknown”: poate a ajuns.
 */
export type SendOutcome = "sent" | "refused" | "failed" | "unknown";
export function sendOutcome(response: { status: number; ok: boolean } | null): SendOutcome {
  if (!response) return "unknown";
  if (response.status === 200 && response.ok) return "sent";
  if (response.status === 400 || response.status === 403) return "refused";
  return response.status > 400 && response.status < 500 ? "failed" : "unknown";
}
