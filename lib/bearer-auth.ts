/*
 * Adresele deschise doar unui program care știe un token: /api/mcp (MCP_TOKEN) și /api/voce/cerere (VOICE_TOKEN).
 * Fără importuri din proiect: se testează direct cu Node (lib/__tests__/mcp.test.ts).
 */
import { createHash, timingSafeEqual } from "node:crypto";

/** Un token mai scurt e considerat nesetat: accesul rămâne închis. */
const MIN_SECRET_LENGTH = 32;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** `header` = antetul Authorization, `secret` = tokenul din variabilele de mediu. */
export function isBearerAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < MIN_SECRET_LENGTH) return false;
  const token = /^Bearer (\S+)$/i.exec(header ?? "")?.[1];
  if (!token) return false;
  // Comparăm amprentele: au mereu aceeași lungime, iar durata nu depinde de token.
  return timingSafeEqual(sha256(token), sha256(secret));
}
