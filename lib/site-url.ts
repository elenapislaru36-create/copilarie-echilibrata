/*
 * Adresa site-ului pentru linkurile absolute (Telegram: „Deschide în panoul admin”, butonul Mini App).
 * Fără importuri: se testează direct cu Node (lib/__tests__/pure.test.ts).
 */

let warned = false;

/**
 * SITE_URL (opțional, doar pe server, de ex. https://domeniul-meu.md) are prioritate,
 * ca linkurile să nu depindă de antetul Host al cererii. Dacă lipsește, se folosește
 * adresa cererii, ca înainte. Se acceptă doar https (și http pe localhost, pentru dezvoltare);
 * o valoare greșită e ignorată, cu un avertisment o singură dată, fără să scrie valoarea.
 */
export function getSiteOrigin(request: Request, siteUrl: string | undefined = process.env.SITE_URL): string {
  const requestOrigin = new URL(request.url).origin;
  const value = siteUrl?.trim();
  if (!value) return requestOrigin;

  try {
    const url = new URL(value);
    const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol === "https:" || (url.protocol === "http:" && isLocal)) return url.origin;
  } catch {
    // nu e un URL: cade mai jos, la avertisment
  }

  if (!warned) {
    warned = true;
    console.warn("[site-url] SITE_URL nu e o adresă https validă; folosesc adresa cererii.");
  }
  return requestOrigin;
}
