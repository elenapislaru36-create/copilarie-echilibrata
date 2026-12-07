import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "./config";

/**
 * Client Supabase pentru componente de server și acțiuni de server, legat de
 * sesiunea administratorului (cookie). Respectă regulile RLS din baza de date.
 * Returnează null dacă Supabase nu e configurat.
 */
export async function createSupabaseServerClient() {
  const config = getSupabasePublicConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Apelat dintr-o componentă de server: cookie-urile se reîmprospătează în proxy.ts.
        }
      },
    },
  });
}
