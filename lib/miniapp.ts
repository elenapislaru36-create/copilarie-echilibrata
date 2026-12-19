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
  | { ok: true; firstName: string; requests: MiniAppRequest[]; images: MiniAppImage[]; imagesLeft: number }
  | { ok: false; error: "unauthorized" | "server" };

/** Răspunsul POST /api/tg/cerere. */
export type MiniAppSubmitResponse =
  | { ok: true; requests: MiniAppRequest[] }
  | {
      ok: false;
      error: "unauthorized" | "validation" | "too_soon" | "daily_limit" | "global_limit" | "server";
      fields?: Partial<Record<"age" | "topic" | "phone" | "comment", string>>;
    };

/* ───────────── Ilustrații generate (punctul 6) ───────────── */

export const MINIAPP_IMAGE_STYLES = ["watercolor", "coloring", "cartoon"] as const;
export type MiniAppImageStyle = (typeof MINIAPP_IMAGE_STYLES)[number];

export const MINIAPP_IMAGE_PROMPT_MIN = 3;
export const MINIAPP_IMAGE_PROMPT_MAX = 200;
/** Câte ilustrații poate genera un utilizator Telegram în 24 de ore. */
export const MINIAPP_IMAGES_PER_DAY = 3;

export const isMiniAppImageStyle = (value: unknown): value is MiniAppImageStyle =>
  typeof value === "string" && (MINIAPP_IMAGE_STYLES as readonly string[]).includes(value);

/** O ilustrație din istoria utilizatorului (doar ale lui). url = link semnat, valabil o oră. */
export interface MiniAppImage {
  id: string;
  createdAt: string;
  prompt: string;
  style: MiniAppImageStyle;
  url: string | null;
}

/** Răspunsul POST /api/tg/imagine. */
export type MiniAppImageResponse =
  | {
      ok: true;
      image: MiniAppImage;
      images: MiniAppImage[];
      imagesLeft: number;
    }
  | {
      ok: false;
      error:
        | "unauthorized"
        | "validation"
        | "blocked"
        | "daily_limit"
        | "busy"
        | "attempts"
        | "global_limit"
        | "generation"
        | "server";
      imagesLeft?: number;
    };
