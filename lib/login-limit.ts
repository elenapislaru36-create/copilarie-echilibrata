import { createHmac } from "node:crypto";

/*
 * Limita încercărilor de logare în panoul admin (N2 din reaudit).
 * În bază ajung doar amprente HMAC (cu cheia secretă a serverului), nu IP-ul și nu emailul.
 * Importă doar node:crypto, ca testele să-l poată încărca direct cu Node.
 */

export type LoginAttemptHashes = { ip: string; pair: string; email: string };

function fingerprint(secret: string, value: string): string {
  return createHmac("sha256", secret).update(value).digest("hex");
}

/** Trei amprente: IP-ul, perechea (IP, email) și emailul. Emailul se compară fără spații și fără majuscule. */
export function loginAttemptHashes(secret: string, ip: string, email: string): LoginAttemptHashes {
  const normalizedEmail = email.trim().toLowerCase();
  return {
    ip: fingerprint(secret, `login-limita:ip:${ip}`),
    pair: fingerprint(secret, `login-limita:pair:${ip}\n${normalizedEmail}`),
    email: fingerprint(secret, `login-limita:email:${normalizedEmail}`),
  };
}

/** Răspunsul funcției claim_login_attempt: doar „ok” lasă logarea să continue (fail-closed). */
export function loginSlotReply(data: unknown): "ok" | "limited" | "error" {
  if (data === "ok") return "ok";
  if (data === "limited") return "limited";
  return "error";
}
