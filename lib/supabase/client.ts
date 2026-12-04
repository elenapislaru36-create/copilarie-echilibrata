import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Клиент Supabase — заложен в стек, но в первой итерации НЕ используется.
 * Возвращает null, пока не заданы переменные окружения, поэтому сайт
 * собирается и работает без базы данных.
 *
 * Пример использования во 2-й итерации:
 *   const supabase = getSupabaseClient();
 *   if (supabase) { const { data } = await supabase.from("faq").select("*"); }
 */
let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) return null;

  if (!client) {
    client = createClient(url, key);
  }
  return client;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
