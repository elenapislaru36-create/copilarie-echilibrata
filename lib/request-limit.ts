/*
 * Ajutoare pure pentru limita formularului de cereri (/api/cereri).
 * Fără importuri, ca testele să le poată încărca direct cu Node.
 */

const MAX_IP_LENGTH = 100;
const HEXTET = /^[0-9a-f]{1,4}$/;
const MAPPED_IPV4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/;

/**
 * Prefixul /64 al unei adrese IPv6, în formă normalizată ("2001:db8:1:2::/64").
 * Un atacator primește de obicei un /64 întreg, deci îl socotim un singur vizitator.
 * Întoarce null dacă textul nu e o adresă IPv6 pe care o putem citi sigur.
 */
function ipv6Prefix64(address: string): string | null {
  const parts = address.split("::");
  if (parts.length > 2) return null;
  const head = parts[0] ? parts[0].split(":") : [];
  const tail = parts.length === 2 && parts[1] ? parts[1].split(":") : [];
  if (parts.length === 1 && head.length !== 8) return null;
  if (parts.length === 2 && head.length + tail.length > 7) return null;
  if (![...head, ...tail].every((part) => HEXTET.test(part))) return null;

  const full =
    parts.length === 2 ? [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail] : head;
  return `${full
    .slice(0, 4)
    .map((part) => parseInt(part, 16).toString(16))
    .join(":")}::/64`;
}

/**
 * Cheia vizitatorului pentru limită: IP-ul pus de Vercel (care suprascrie
 * x-forwarded-for, deci clientul nu îl poate falsifica). IPv6 se reduce la /64.
 * Fără antet, toți cad în aceeași găleată "unknown" (mai strict, nu mai larg).
 */
export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = headers.get("x-real-ip")?.trim();
  const raw = (forwarded || real || "unknown").slice(0, MAX_IP_LENGTH);
  if (!raw.includes(":")) return raw;

  const address = raw.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  const mapped = MAPPED_IPV4.exec(address);
  if (mapped) return mapped[1];
  return ipv6Prefix64(address) ?? raw;
}

/** Doar „application/json” (cu sau fără charset): altfel browserul ar trimite cererea fără verificare CORS. */
export function isJsonContentType(value: string | null): boolean {
  if (!value) return false;
  return value.split(";")[0].trim().toLowerCase() === "application/json";
}

/**
 * Răspunsul funcției claim_request_slot pentru formularul public.
 * null = locul e rezervat; altfel răspunsul de trimis. alert = prima atingere a plafonului zilnic.
 */
export function formSlotReply(
  slot: unknown,
): null | { status: 429 | 503; error: "rate_limited" | "rate_limited_global" | "server"; alert: boolean } {
  if (slot === "ok") return null;
  if (slot === "visitor") return { status: 429, error: "rate_limited", alert: false };
  if (slot === "global") return { status: 429, error: "rate_limited_global", alert: false };
  if (slot === "global_alert") return { status: 429, error: "rate_limited_global", alert: true };
  return { status: 503, error: "server", alert: false };
}
