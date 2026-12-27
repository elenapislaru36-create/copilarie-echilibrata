/*
 * CRM: etapele pâlniei și sursele clienților. Valorile sunt aceleași ca în
 * baza de date (supabase/crm.sql), textele afișate stau în content/ro/admin.ts.
 */

export const CLIENT_STAGES = ["new", "contacted", "scheduled", "paid", "lost"] as const;
export type ClientStage = (typeof CLIENT_STAGES)[number];

export const CLIENT_SOURCES = ["site", "manual", "telegram", "document", "voice"] as const;
export type ClientSource = (typeof CLIENT_SOURCES)[number];

export function isClientStage(value: unknown): value is ClientStage {
  return typeof value === "string" && (CLIENT_STAGES as readonly string[]).includes(value);
}

export function isClientSource(value: unknown): value is ClientSource {
  return typeof value === "string" && (CLIENT_SOURCES as readonly string[]).includes(value);
}

export const NOTES_MAX = 4000;

export interface ClientRow {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  phone: string | null;
  source: ClientSource;
  stage: ClientStage;
  message: string | null;
  notes: string;
  request_id: string | null;
  telegram_username: string | null;
}

export interface StageEventRow {
  id: number;
  from_stage: ClientStage | null;
  to_stage: ClientStage;
  changed_at: string;
  /** 'mcp' = mutat prin Claude (supabase/mcp.sql); null = din panou, formular sau Telegram */
  via: "mcp" | null;
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
