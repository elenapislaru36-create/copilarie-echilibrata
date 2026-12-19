"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { describeError } from "@/lib/log";
import { loginAttemptHashes, loginSlotReply } from "@/lib/login-limit";
import { clientIp } from "@/lib/request-limit";
import { isRequestStatus } from "@/lib/requests";
import { createSupabaseSecretClient } from "@/lib/supabase/secret";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginState = { error: "invalid" | "notAdmin" | "notConfigured" | "tooMany" | null };

/**
 * Limita încercărilor de logare (N2): rezervă atomic o încercare în Postgres, ÎNAINTE de verificarea parolei.
 * Fail-closed: orice eroare înseamnă „nu acum”, nu „treci”.
 */
async function claimLoginAttempt(email: string): Promise<"ok" | "limited" | "error"> {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const admin = createSupabaseSecretClient();
  if (!secretKey || !admin) return "error";
  const hashes = loginAttemptHashes(secretKey, clientIp(await headers()), email);
  const { data, error } = await admin.rpc("claim_login_attempt", {
    p_ip_hash: hashes.ip,
    p_pair_hash: hashes.pair,
    p_email_hash: hashes.email,
  });
  if (error) {
    console.error("[admin] Eroare la limita logării:", describeError(error));
    return "error";
  }
  return loginSlotReply(data);
}

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "notConfigured" };

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "invalid" };

  const attempt = await claimLoginAttempt(email);
  if (attempt === "limited") return { error: "tooMany" };
  if (attempt !== "ok") return { error: "notConfigured" };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "invalid" };

  const session = await getAdminSession();
  if (session.status !== "admin") {
    await supabase.auth.signOut();
    return { error: "notAdmin" };
  }

  redirect("/admin/crm");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}

export type PasswordState = { result: "saved" | "tooShort" | "mismatch" | "error" | null };

/** Ca în formular (components/admin/PasswordForm.tsx). */
const PASSWORD_MIN = 10;

export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < PASSWORD_MIN) return { result: "tooShort" };
  if (password !== confirm) return { result: "mismatch" };

  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  // Schimbă parola contului logat acum; Supabase o păstrează doar ca hash.
  const { error } = await session.supabase.auth.updateUser({ password });
  if (error) {
    console.error("[admin] Parola nu a fost schimbată:", error.code ?? error.status, error.message);
    return { result: "error" };
  }
  return { result: "saved" };
}

export type StatusState = { result: "saved" | "error" | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateStatus(_prev: StatusState, formData: FormData): Promise<StatusState> {
  const id = String(formData.get("id") ?? "");
  const status = formData.get("status");
  if (!UUID.test(id) || !isRequestStatus(status)) return { result: "error" };

  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  const { error } = await session.supabase.from("requests").update({ status }).eq("id", id);
  if (error) return { result: "error" };

  revalidatePath("/admin");
  revalidatePath(`/admin/cereri/${id}`);
  return { result: "saved" };
}
