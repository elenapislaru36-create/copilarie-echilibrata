/*
 * Regulile asistentului vocal: secțiunile pe care le poate deschide și cererea pe care o lasă în CRM.
 * Fără importuri cu „@/”, ca testele să le poată încărca direct cu Node.
 */
import { normalizeRequest, validateRequest, type RequestField, type RequestInput } from "./requests.ts";

/**
 * Secțiunile de pe pagina principală (atributul id). Aceeași listă stă în unealta
 * „arata_sectiunea” din ElevenLabs: la o schimbare, se actualizează amândouă.
 */
export const VOICE_SECTIONS = [
  "servicii",
  "varsta",
  "piloni",
  "principii",
  "etape",
  "rutina",
  "intrebari",
  "cerere",
  "surse",
] as const;
export type VoiceSection = (typeof VOICE_SECTIONS)[number];

/** Secțiunea cerută de agent sau null dacă nu există: atunci nu se deschide nimic. */
export function voiceSection(value: unknown): VoiceSection | null {
  return VOICE_SECTIONS.find((id) => id === value) ?? null;
}

const CONVERSATION_ID = /^[A-Za-z0-9_-]{8,80}$/;

export type VoiceProblem = RequestField | "body";
export type VoiceRequest =
  | { ok: true; input: RequestInput; conversationId: string }
  | { ok: false; problem: VoiceProblem };

/** Cererea trimisă de agent: aceleași reguli ca la formularul de pe site. */
export function readVoiceRequest(body: unknown): VoiceRequest {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, problem: "body" };
  const raw = body as Record<string, unknown>;

  const conversationId = raw.conversation_id;
  if (typeof conversationId !== "string" || !CONVERSATION_ID.test(conversationId)) {
    return { ok: false, problem: "body" };
  }

  const input = normalizeRequest({ name: raw.nume, phone: raw.telefon, comment: raw.rezumat });
  const errors = validateRequest(input);
  for (const field of ["name", "phone", "comment"] as const) {
    if (errors[field]) return { ok: false, problem: field };
  }
  return { ok: true, input, conversationId };
}

/** Ce citește agentul. `mesaj` îi spune ce să facă mai departe, nu conține date din CRM. */
export interface VoiceAnswer {
  ok: boolean;
  mesaj: string;
}

const SERVER_ERROR = "Cererea NU a fost salvată. Spuneți-i părintelui să folosească formularul de pe site.";

const PROBLEMS: Record<VoiceProblem, string> = {
  name: "Cererea NU a fost salvată: numele nu este valid. Cereți din nou numele, doar litere.",
  phone: "Cererea NU a fost salvată: telefonul nu este valid. Cereți din nou numărul, cifră cu cifră (8–15 cifre).",
  comment: "Cererea NU a fost salvată: lipsește rezumatul convorbirii (5–1000 de caractere).",
  body: SERVER_ERROR,
};

/** Greșelile pe care agentul le poate corecta primesc 200, ca el să primească sigur mesajul. */
export function voiceProblemReply(problem: VoiceProblem): { status: 200 | 400; body: VoiceAnswer } {
  return { status: problem === "body" ? 400 : 200, body: { ok: false, mesaj: PROBLEMS[problem] } };
}

export interface VoiceReply {
  status: 200 | 503;
  body: VoiceAnswer;
  /** Clientul nou creat (pentru notificare); null dacă nu s-a creat nimic. */
  created: { id: string; createdAt: string } | null;
}

export const voiceServerError: VoiceReply = {
  status: 503,
  body: { ok: false, mesaj: SERVER_ERROR },
  created: null,
};

/** Răspunsul după funcția Postgres create_voice_client. Orice altă formă înseamnă „nu știm”, deci 503. */
export function voiceReply(data: unknown): VoiceReply {
  if (!data || typeof data !== "object") return voiceServerError;
  const { result, id, created_at: createdAt } = data as Record<string, unknown>;

  if (result === "created" && typeof id === "string" && typeof createdAt === "string") {
    return {
      status: 200,
      body: { ok: true, mesaj: "Cererea a fost salvată. Echipa sună înapoi de luni până vineri, între 9:00 și 18:00." },
      created: { id, createdAt },
    };
  }
  if (result === "duplicate") {
    return {
      status: 200,
      body: {
        ok: true,
        mesaj:
          "Cererea din această convorbire era deja înregistrată; datele nu s-au schimbat. Pentru o corectură, părintele folosește formularul de pe site.",
      },
      created: null,
    };
  }
  if (result === "limit") {
    return {
      status: 200,
      body: {
        ok: false,
        mesaj: "Cererea NU a fost salvată: astăzi au fost prea multe cereri vocale. Părintele poate folosi formularul de pe site.",
      },
      created: null,
    };
  }
  return voiceServerError;
}
