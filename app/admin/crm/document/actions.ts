"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { getRecognitionProvider, recognizeQuestionnaire, type RecognitionResult } from "@/lib/document-recognition";
import {
  DOCUMENT_BUCKET,
  DOCUMENT_EXTENSIONS,
  DOCUMENT_MAX_BYTES,
  EMPTY_QUESTIONNAIRE,
  QUESTIONNAIRE_FIELDS,
  QUESTIONNAIRE_LIMITS,
  buildDocumentSummary,
  sniffDocumentType,
  type DocumentMimeType,
  type QuestionnaireField,
  type QuestionnaireValues,
} from "@/lib/documents";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { describeError } from "@/lib/log";
import { RECOGNITION_CONSENT_FIELD, hasRecognitionConsent } from "@/lib/recognition-consent";
import { validateField, type FieldErrorCode } from "@/lib/requests";

async function requireAdmin() {
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");
  return session;
}

export type FileErrorCode = "missing" | "type" | "size";

/** Verifică fișierul pe server: mărimea și tipul real (după conținut, nu după nume). */
async function readDocument(
  formData: FormData,
): Promise<{ ok: true; bytes: Buffer; mimeType: DocumentMimeType; name: string } | { ok: false; error: FileErrorCode }> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "missing" };
  if (file.size > DOCUMENT_MAX_BYTES) return { ok: false, error: "size" };

  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = sniffDocumentType(bytes);
  if (!mimeType) return { ok: false, error: "type" };

  return { ok: true, bytes, mimeType, name: file.name.slice(0, 255) };
}

/* ───────────── Pasul 1: recunoașterea (nu salvează nimic) ───────────── */

export type RecognizeState =
  | RecognitionResult
  | { status: "invalid_file"; error: FileErrorCode }
  | { status: "consent_required" };

export async function recognizeDocument(formData: FormData): Promise<RecognizeState> {
  await requireAdmin();

  // Fotografia pleacă la AI doar cu acordul părintelui pentru exact furnizorul care o primește acum.
  // Verificarea e înaintea citirii fișierului: fără acord nu se trimite nimic nicăieri.
  if (!hasRecognitionConsent(formData.get(RECOGNITION_CONSENT_FIELD), getRecognitionProvider())) {
    return { status: "consent_required" };
  }

  const document = await readDocument(formData);
  if (!document.ok) return { status: "invalid_file", error: document.error };

  return recognizeQuestionnaire(document.bytes, document.mimeType);
}

/* ───────────── Pasul 2: salvarea după verificare ───────────── */

export type SaveDocumentState = {
  fileError?: FileErrorCode;
  /** Pentru nume și telefon, codurile din validateField; pentru celelalte câmpuri doar "tooLong". */
  errors: Partial<Record<QuestionnaireField, FieldErrorCode>>;
  saveError: boolean;
};

const collapse = (value: string) => value.replace(/\s+/g, " ").trim();

/** Câmpurile cum le-a dat Claude (trimise înapoi de browser); null dacă au fost completate de mână. */
function parseExtracted(raw: FormDataEntryValue | null): QuestionnaireValues | null {
  if (typeof raw !== "string" || raw === "" || raw.length > 5000) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const extracted = { ...EMPTY_QUESTIONNAIRE };
    for (const field of QUESTIONNAIRE_FIELDS) {
      const fieldValue = (value as Record<string, unknown>)[field];
      extracted[field] = typeof fieldValue === "string" ? fieldValue.slice(0, QUESTIONNAIRE_LIMITS[field]) : "";
    }
    return extracted;
  } catch {
    return null;
  }
}

export async function saveDocumentClient(formData: FormData): Promise<SaveDocumentState> {
  const session = await requireAdmin();

  const values = { ...EMPTY_QUESTIONNAIRE };
  for (const field of QUESTIONNAIRE_FIELDS) {
    const raw = String(formData.get(field) ?? "");
    values[field] = field === "ingrijorare" ? raw.trim() : collapse(raw);
  }

  const errors: SaveDocumentState["errors"] = {};
  const nameError = validateField("name", values.nume_parinte);
  if (nameError) errors.nume_parinte = nameError;
  // Telefonul poate lipsi de pe foaie; dacă e scris, trebuie să fie corect.
  if (values.telefon) {
    const phoneError = validateField("phone", values.telefon);
    if (phoneError) errors.telefon = phoneError;
  }
  for (const field of ["nume_copil", "varsta_copil", "ingrijorare", "de_unde_a_aflat"] as const) {
    if (values[field].length > QUESTIONNAIRE_LIMITS[field]) errors[field] = "tooLong";
  }

  const document = await readDocument(formData);
  const fileError = document.ok ? undefined : document.error;
  if (Object.keys(errors).length > 0 || fileError || !document.ok) return { errors, fileError, saveError: false };

  // 1. Fișierul, în bucket-ul privat
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const storagePath = `${now.getUTCFullYear()}/${month}/${randomUUID()}.${DOCUMENT_EXTENSIONS[document.mimeType]}`;
  const storage = session.supabase.storage.from(DOCUMENT_BUCKET);

  const { error: uploadError } = await storage.upload(storagePath, document.bytes, {
    contentType: document.mimeType,
    upsert: false,
  });
  if (uploadError) {
    console.error("[documente] Eroare la urcarea fișierului:", describeError(uploadError));
    return { errors: {}, saveError: true };
  }

  // 2. Clientul și rândul din client_documents, împreună (o singură tranzacție în baza de date)
  const summaryLabels = getDictionary(defaultLocale).admin.crm.document.summary;
  const { data: clientId, error: saveError } = await session.supabase.rpc("create_client_from_document", {
    p_name: values.nume_parinte,
    p_phone: values.telefon,
    p_message: buildDocumentSummary(values, summaryLabels),
    p_storage_path: storagePath,
    p_mime_type: document.mimeType,
    p_original_name: document.name,
    p_extracted: parseExtracted(formData.get("extracted")),
  });

  if (saveError || typeof clientId !== "string") {
    console.error("[documente] Eroare la salvarea clientului:", describeError(saveError));
    // Nu lăsăm fișierul fără client.
    const { error: removeError } = await storage.remove([storagePath]);
    if (removeError) {
      console.error("[documente] Nu am putut șterge fișierul rămas:", storagePath, describeError(removeError));
    }
    return { errors: {}, saveError: true };
  }

  revalidatePath("/admin/crm");
  redirect(`/admin/crm/${clientId}`);
}
