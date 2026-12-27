/*
 * Content-Security-Policy pentru paginile site-ului (M3 din auditul de securitate).
 * proxy.ts generează un nonce nou la fiecare cerere; Next.js îl pune singur pe scripturile lui,
 * iar un script fără nonce (de exemplu unul injectat) nu rulează.
 * Fără importuri, ca testele să le poată încărca direct cu Node.
 */

const NONCE_RE = /^[A-Za-z0-9+/]+=*$/;

/** /tg și /tg/… se deschid în Telegram Web, într-un iframe de pe web.telegram.org. */
function isMiniAppPath(path: string): boolean {
  return path === "/tg" || path.startsWith("/tg/");
}

/**
 * Originea (schemă + gazdă + port) a unui URL, doar dacă e https:// sau http:// pe localhost.
 * Orice altceva → null, iar imaginile din acea sursă nu sunt permise (fail-closed).
 */
export function cspOrigin(url: string | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol === "https:") return parsed.origin;
  if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
    return parsed.origin;
  }
  return null;
}

export function buildCsp(options: {
  nonce: string;
  path: string;
  isDev: boolean;
  imageOrigin: string | null;
  /** Asistentul vocal e pornit (NEXT_PUBLIC_VOICE_AGENT_ID): pagina principală se poate conecta la ElevenLabs. */
  voice?: boolean;
}): string {
  const { nonce, path, isDev, imageOrigin, voice = false } = options;
  if (!NONCE_RE.test(nonce)) throw new Error("CSP: nonce invalid");

  const directives = [
    "default-src 'self'",
    // https://telegram.org contează doar în browserele vechi; cele noi urmează 'strict-dynamic'.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://telegram.org${isDev ? " 'unsafe-eval'" : ""}`,
    // Stilurile inline rămân permise: Next.js, atributul style= și scriptul Telegram le folosesc.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data:${imageOrigin ? ` ${imageOrigin}` : ""}`,
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws:" : ""}${voice && path === "/" ? " wss://api.elevenlabs.io" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    isMiniAppPath(path) ? "frame-ancestors 'self' https://web.telegram.org" : "frame-ancestors 'none'",
  ];
  return directives.join("; ");
}
