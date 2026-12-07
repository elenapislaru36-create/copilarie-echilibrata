/*
 * Variabilele de mediu Supabase. Valorile reale stau DOAR în setările Vercel
 * (Settings → Environment Variables) și local în .env.local (ignorat de git).
 */

export function getSupabasePublicConfig(): { url: string; publishableKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && publishableKey ? { url, publishableKey } : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}
