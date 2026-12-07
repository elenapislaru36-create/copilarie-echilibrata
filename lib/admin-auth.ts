import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "./supabase/server";

export type AdminSession =
  | { status: "not_configured" }
  | { status: "anonymous" }
  | { status: "not_admin"; supabase: SupabaseClient; user: User }
  | { status: "admin"; supabase: SupabaseClient; user: User };

/**
 * Cine deschide panoul admin? Verifică utilizatorul la serverul Supabase
 * (getUser) și apartenența la tabelul `admins`.
 */
export async function getAdminSession(): Promise<AdminSession> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "not_configured" };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "anonymous" };

  const { data: adminRow } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!adminRow) return { status: "not_admin", supabase, user };

  return { status: "admin", supabase, user };
}
