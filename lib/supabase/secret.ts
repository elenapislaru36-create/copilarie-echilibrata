import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase cu cheia SECRETĂ, folosit doar pe server (ruta /api/cereri)
 * ca să salveze cererile noi. Nu importați acest fișier în componente client.
 * Returnează null dacă variabilele nu sunt setate.
 */
export function createSupabaseSecretClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) return null;

  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
