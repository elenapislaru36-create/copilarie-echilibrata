"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { NOTES_MAX, UUID_PATTERN, isClientStage } from "@/lib/crm";
import { describeError } from "@/lib/log";
import { validateField, type FieldErrorCode } from "@/lib/requests";

const collapse = (value: string) => value.replace(/\s+/g, " ").trim();

async function requireAdmin() {
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");
  return session;
}

/* ───────────── Client nou, adăugat manual ───────────── */

export type AddClientState = {
  errors: { name?: FieldErrorCode; phone?: FieldErrorCode; notes?: "tooLong" };
  saveError: boolean;
  values: { name: string; phone: string; notes: string };
};

export async function addClient(_prev: AddClientState, formData: FormData): Promise<AddClientState> {
  const values = {
    name: collapse(String(formData.get("name") ?? "")),
    phone: collapse(String(formData.get("phone") ?? "")),
    notes: String(formData.get("notes") ?? "").trim(),
  };

  const errors: AddClientState["errors"] = {};
  const nameError = validateField("name", values.name);
  const phoneError = validateField("phone", values.phone);
  if (nameError) errors.name = nameError;
  if (phoneError) errors.phone = phoneError;
  if (values.notes.length > NOTES_MAX) errors.notes = "tooLong";
  if (Object.keys(errors).length > 0) return { errors, saveError: false, values };

  const session = await requireAdmin();
  const { data, error } = await session.supabase
    .from("clients")
    .insert({ name: values.name, phone: values.phone, notes: values.notes, source: "manual", stage: "new" })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[crm] Eroare la adăugarea clientului:", describeError(error));
    return { errors: {}, saveError: true, values };
  }

  revalidatePath("/admin/crm");
  redirect(`/admin/crm/${data.id}`);
}

/* ───────────── Mutarea pe altă etapă ───────────── */

export type StageState = { result: "saved" | "error" | null };

export async function changeStage(_prev: StageState, formData: FormData): Promise<StageState> {
  const id = String(formData.get("id") ?? "");
  const stage = formData.get("stage");
  if (!UUID_PATTERN.test(id) || !isClientStage(stage)) return { result: "error" };

  const session = await requireAdmin();
  const { error } = await session.supabase.from("clients").update({ stage }).eq("id", id);
  if (error) {
    console.error("[crm] Eroare la schimbarea etapei:", describeError(error));
    return { result: "error" };
  }

  revalidatePath("/admin/crm");
  revalidatePath(`/admin/crm/${id}`);
  return { result: "saved" };
}

/* ───────────── Notițele administratorului ───────────── */

export type NotesState = { result: "saved" | "error" | null };

export async function saveNotes(_prev: NotesState, formData: FormData): Promise<NotesState> {
  const id = String(formData.get("id") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();
  if (!UUID_PATTERN.test(id) || notes.length > NOTES_MAX) return { result: "error" };

  const session = await requireAdmin();
  const { error } = await session.supabase.from("clients").update({ notes }).eq("id", id);
  if (error) {
    console.error("[crm] Eroare la salvarea notițelor:", describeError(error));
    return { result: "error" };
  }

  revalidatePath(`/admin/crm/${id}`);
  return { result: "saved" };
}
