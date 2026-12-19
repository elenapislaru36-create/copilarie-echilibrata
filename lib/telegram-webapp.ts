import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Verificarea datelor pe care Telegram le dă Mini App-ului (Telegram.WebApp.initData).
 * DOAR pe server: folosește tokenul botului. Browserul trimite initData așa cum l-a primit,
 * iar serverul verifică semnătura (hash) — fără ea nu credem nimic din ce spune browserul.
 * Algoritmul: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */

export interface TelegramUser {
  id: number;
  firstName: string;
  lastName: string;
  username: string | null;
}

/** Cât timp acceptăm aceleași date de la Telegram (o oră), ca un initData vechi, copiat, să nu mai fie bun.
 *  Telegram dă un initData nou la fiecare deschidere a Mini App-ului. */
const MAX_AGE_SECONDS = 60 * 60;
/** Toleranța pentru ceasuri nesincronizate: un auth_date mai „din viitor” de atât e respins. */
const MAX_FUTURE_SECONDS = 60;

export function verifyInitData(initData: unknown, botToken: string, now = Date.now()): TelegramUser | null {
  if (typeof initData !== "string" || initData.length === 0 || initData.length > 4096) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return null;
  params.delete("hash");

  // Toate câmpurile, în afară de hash, sortate alfabetic, „cheie=valoare”, unite cu \n.
  const dataCheckString = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("\n");

  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secretKey).update(dataCheckString).digest();
  const received = Buffer.from(hash, "hex");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;

  const authDate = Number(params.get("auth_date"));
  const nowSeconds = now / 1000;
  if (!Number.isFinite(authDate)) return null;
  if (nowSeconds - authDate > MAX_AGE_SECONDS || authDate - nowSeconds > MAX_FUTURE_SECONDS) return null;

  try {
    const user: unknown = JSON.parse(params.get("user") ?? "");
    if (!user || typeof user !== "object") return null;
    const { id, first_name, last_name, username } = user as Record<string, unknown>;
    if (typeof id !== "number" || !Number.isSafeInteger(id) || typeof first_name !== "string") return null;
    return {
      id,
      firstName: first_name.trim(),
      lastName: typeof last_name === "string" ? last_name.trim() : "",
      username: typeof username === "string" && username ? username : null,
    };
  } catch {
    return null;
  }
}

/** Verifică initData cu tokenul din variabilele de mediu. null dacă lipsește tokenul sau datele nu sunt de la Telegram. */
export function getTelegramUser(initData: unknown): TelegramUser | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("[mini-app] TELEGRAM_BOT_TOKEN lipsește: nu pot verifica utilizatorul.");
    return null;
  }
  return verifyInitData(initData, token);
}

/** Numele pentru CRM: prenumele și numele din Telegram (coloana clients.name cere 2–80 de caractere). */
export function telegramDisplayName(user: TelegramUser): string {
  let name = `${user.firstName} ${user.lastName}`.replace(/\s+/g, " ").trim();
  if (name.length < 2) name = user.username ? `${name} @${user.username}`.trim() : `${name} (Telegram)`.trim();
  return name.slice(0, 80);
}
