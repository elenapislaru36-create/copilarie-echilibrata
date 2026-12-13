/*
 * Telegram Mini App: tipurile comune pentru pagina /tg (browser) și rutele /api/tg/* (server).
 * Fără chei aici: fișierul se poate importa și în componente client.
 */
import type { ClientStage } from "./crm";

export const MINIAPP_AGES = ["3-5", "5-7", "7-11", "11-15"] as const;
export type MiniAppAge = (typeof MINIAPP_AGES)[number];

export const MINIAPP_TOPICS = ["education", "nutrition", "reading", "screens"] as const;
export type MiniAppTopic = (typeof MINIAPP_TOPICS)[number];

export const MINIAPP_COMMENT_MAX = 500;

export const isMiniAppAge = (value: unknown): value is MiniAppAge =>
  typeof value === "string" && (MINIAPP_AGES as readonly string[]).includes(value);

export const isMiniAppTopic = (value: unknown): value is MiniAppTopic =>
  typeof value === "string" && (MINIAPP_TOPICS as readonly string[]).includes(value);

/** O cerere a utilizatorului, așa cum o vede el în „Cererile mele” (doar ale lui). */
export interface MiniAppRequest {
  id: string;
  createdAt: string;
  stage: ClientStage;
  summary: string;
}

/** Răspunsul POST /api/tg/sesiune. */
export type SessionResponse =
  | { ok: true; firstName: string; requests: MiniAppRequest[] }
  | { ok: false; error: "unauthorized" | "server" };

/** Răspunsul POST /api/tg/cerere. */
export type MiniAppSubmitResponse =
  | { ok: true; requests: MiniAppRequest[] }
  | {
      ok: false;
      error: "unauthorized" | "validation" | "too_soon" | "daily_limit" | "server";
      fields?: Partial<Record<"age" | "topic" | "phone" | "comment", string>>;
    };
