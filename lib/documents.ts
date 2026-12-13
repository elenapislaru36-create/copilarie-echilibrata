/*
 * Chestionarele de hârtie → CRM: tipurile de fișiere, limitele și câmpurile.
 * Fișierul se poate importa și în componente client (nu conține chei).
 * Tabelul și bucket-ul: supabase/documente.sql.
 */

export const DOCUMENT_BUCKET = "documente";

/** Pe Vercel o cerere către o funcție are cel mult 4,5 MB: rămânem sub, cu loc pentru câmpurile formularului. */
export const DOCUMENT_MAX_BYTES = 4 * 1024 * 1024; // 4 MB

export const DOCUMENT_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
export type DocumentMimeType = (typeof DOCUMENT_MIME_TYPES)[number];

/** Pentru atributul `accept` al câmpului de fișier. */
export const DOCUMENT_ACCEPT = DOCUMENT_MIME_TYPES.join(",");

export const DOCUMENT_EXTENSIONS: Record<DocumentMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export function isDocumentMimeType(value: unknown): value is DocumentMimeType {
  return typeof value === "string" && (DOCUMENT_MIME_TYPES as readonly string[]).includes(value);
}

/**
 * Tipul real al fișierului, după primii octeți (nu după ce spune browserul).
 * Returnează null pentru orice alt fel de fișier.
 */
export function sniffDocumentType(bytes: Uint8Array): DocumentMimeType | null {
  const startsWith = (signature: number[], offset = 0) =>
    bytes.length >= offset + signature.length && signature.every((byte, i) => bytes[offset + i] === byte);

  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  return null;
}

/** Câmpurile chestionarului, așa cum le întoarce recunoașterea și cum le editează administratorul. */
export const QUESTIONNAIRE_FIELDS = [
  "nume_parinte",
  "telefon",
  "nume_copil",
  "varsta_copil",
  "ingrijorare",
  "de_unde_a_aflat",
] as const;
export type QuestionnaireField = (typeof QUESTIONNAIRE_FIELDS)[number];
export type QuestionnaireValues = Record<QuestionnaireField, string>;

/** Lungimea maximă a fiecărui câmp pe ecranul de verificare. */
export const QUESTIONNAIRE_LIMITS: Record<QuestionnaireField, number> = {
  nume_parinte: 80,
  telefon: 30,
  nume_copil: 80,
  varsta_copil: 30,
  ingrijorare: 600,
  de_unde_a_aflat: 200,
};

export const EMPTY_QUESTIONNAIRE: QuestionnaireValues = {
  nume_parinte: "",
  telefon: "",
  nume_copil: "",
  varsta_copil: "",
  ingrijorare: "",
  de_unde_a_aflat: "",
};

/** Câmpul `message` din `clients` are cel mult 1000 de caractere (supabase/crm.sql). */
export const CLIENT_MESSAGE_MAX = 1000;

/**
 * Rezumatul lizibil pentru fișa clientului: copilul, vârsta, ce îl îngrijorează, de unde a aflat.
 * `labels` vin din content/ro/admin.ts. Rândurile goale se omit.
 */
export function buildDocumentSummary(
  values: QuestionnaireValues,
  labels: Record<"child" | "age" | "concern" | "heardFrom", string>,
): string {
  const lines = [
    [labels.child, values.nume_copil],
    [labels.age, values.varsta_copil],
    [labels.concern, values.ingrijorare],
    [labels.heardFrom, values.de_unde_a_aflat],
  ]
    .filter(([, value]) => value.trim() !== "")
    .map(([label, value]) => `${label}: ${value.trim()}`);

  const summary = lines.join("\n");
  return summary.length > CLIENT_MESSAGE_MAX ? `${summary.slice(0, CLIENT_MESSAGE_MAX - 1)}…` : summary;
}
