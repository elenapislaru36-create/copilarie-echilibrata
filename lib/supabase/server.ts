import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "./config";
import { adminCookieOptions } from "./cookie-options";

/**
 * Client Supabase pentru componente de server și acțiuni de server, legat de
 * sesiunea administratorului (cookie). Respectă regulile RLS din baza de date.
 * Returnează null dacă Supabase nu e configurat.
 */
export async function createSupabaseServerClient() {
  const config = getSupabasePublicConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  const secure = process.env.NODE_ENV === "production";

  return createServerClient(config.url, config.publishableKey, {
    // httpOnly/secure/sameSite trec prin cookieOptions; durata (7 zile) o impune adminCookieOptions în setAll,
    // pentru că @supabase/ssr suprascrie mereu maxAge cu 400 de zile.
    cookieOptions: { httpOnly: true, secure, sameSite: "lax", path: "/" },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, adminCookieOptions(options, secure)),
          );
        } catch {
          // Apelat dintr-o componentă de server: cookie-urile se reîmprospătează în proxy.ts.
        }
      },
    },
  });
}
