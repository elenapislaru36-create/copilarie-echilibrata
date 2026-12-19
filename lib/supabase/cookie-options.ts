/*
 * Opțiunile cookie-ului de sesiune admin (N3 din reaudit). @supabase/ssr pune mereu maxAge = 400 de zile
 * și httpOnly = false, chiar dacă îi dăm altceva în cookieOptions (cookies.js), așa că le impunem
 * în setAll, când cookie-ul se scrie efectiv. Fără importuri, ca testele să-l poată încărca direct.
 */

const SEVEN_DAYS = 7 * 24 * 60 * 60;

type CookieOptions = {
  path?: string;
  sameSite?: boolean | "lax" | "strict" | "none";
  httpOnly?: boolean;
  secure?: boolean;
  maxAge?: number;
  [key: string]: unknown;
};

export function adminCookieOptions(options: CookieOptions | undefined, secure: boolean): CookieOptions {
  return {
    ...options,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure,
    // maxAge 0 înseamnă ștergerea cookie-ului (la ieșire): rămâne ștergere.
    maxAge: options?.maxAge === 0 ? 0 : SEVEN_DAYS,
  };
}
