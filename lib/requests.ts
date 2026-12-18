/*
 * Reguli comune pentru cererile din formular: aceleași verificări rulează în
 * browser (pentru mesaje imediate) și pe server (care nu are încredere în browser).
 */

export const REQUEST_STATUSES = ["new", "in_progress", "closed"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export function isRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === "string" && (REQUEST_STATUSES as readonly string[]).includes(value);
}

export const REQUEST_FIELDS = ["name", "phone", "comment"] as const;
export type RequestField = (typeof REQUEST_FIELDS)[number];

export type FieldErrorCode = "required" | "tooShort" | "tooLong" | "invalid";
export type RequestErrors = Partial<Record<RequestField, FieldErrorCode>>;

export interface RequestInput {
  name: string;
  phone: string;
  comment: string;
}

export const REQUEST_LIMITS: Record<RequestField, { min: number; max: number }> = {
  name: { min: 2, max: 80 },
  phone: { min: 8, max: 15 }, // număr de cifre, nu de caractere
  comment: { min: 5, max: 1000 },
};

/** Litere (inclusiv diacritice), spații, cratimă, apostrof și punct. */
const NAME_PATTERN = /^[\p{L}][\p{L}\s.'’-]*$/u;
/** Cifre, spații, plus, paranteze și cratimă: +373 69 123 456, (022) 12-34-56. */
const PHONE_PATTERN = /^\+?[\d\s()-]+$/;

const collapse = (value: string) => value.replace(/\s+/g, " ").trim();

export function normalizeRequest(raw: Partial<Record<RequestField, unknown>>): RequestInput {
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  return {
    name: collapse(text(raw.name)),
    phone: collapse(text(raw.phone)),
    comment: text(raw.comment).trim(),
  };
}

export function validateField(field: RequestField, value: string): FieldErrorCode | null {
  const { min, max } = REQUEST_LIMITS[field];
  if (!value) return "required";

  if (field === "phone") {
    if (!PHONE_PATTERN.test(value)) return "invalid";
    const digits = value.replace(/\D/g, "").length;
    if (digits < min) return "tooShort";
    if (digits > max) return "tooLong";
    return null;
  }

  if (value.length < min) return "tooShort";
  if (value.length > max) return "tooLong";
  if (field === "name" && !NAME_PATTERN.test(value)) return "invalid";
  return null;
}

export function validateRequest(input: RequestInput): RequestErrors {
  const errors: RequestErrors = {};
  for (const field of REQUEST_FIELDS) {
    const error = validateField(field, input[field]);
    if (error) errors[field] = error;
  }
  return errors;
}

/** Răspunsul rutei POST /api/cereri. */
export type SubmitResponse =
  | { ok: true }
  | { ok: false; error: "validation"; errors: RequestErrors }
  | { ok: false; error: "not_configured" | "server" | "bad_request" | "rate_limited" | "rate_limited_global" };
