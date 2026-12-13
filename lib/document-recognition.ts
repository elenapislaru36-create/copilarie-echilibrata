import Anthropic from "@anthropic-ai/sdk";
import {
  EMPTY_QUESTIONNAIRE,
  QUESTIONNAIRE_FIELDS,
  QUESTIONNAIRE_LIMITS,
  type DocumentMimeType,
  type QuestionnaireValues,
} from "./documents";

/*
 * Recunoașterea chestionarelor de hârtie cu Claude API. DOAR pe server:
 * cheia ANTHROPIC_API_KEY nu ajunge niciodată în browser. Nu importați acest
 * fișier în componente client.
 */

const MODEL = "claude-sonnet-5-5";

export function isRecognitionConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export type RecognitionResult =
  | { status: "ok"; fields: QuestionnaireValues }
  | { status: "not_questionnaire" }
  | { status: "not_configured" }
  | { status: "busy" }
  | { status: "error" };

const SYSTEM_PROMPT = `Primești fotografia sau PDF-ul unui chestionar completat de mână de un părinte pentru consultațiile „Copilărie echilibrată” (copii de 3–15 ani). Chestionarul are rândurile: Numele părintelui, Telefon, Numele copilului, Vârsta, Ce vă îngrijorează, De unde ați aflat de noi, Data.

Copiază ce a scris părintele, fără să corectezi sau să completezi. Un câmp pe care nu-l poți citi sigur sau care e gol rămâne șir gol: administratorul verifică și completează singur.

Dacă documentul nu este un astfel de chestionar completat (o altă poză, o foaie goală, alt formular), pune este_chestionar = false, lasă câmpurile goale și scrie în motiv, pe scurt, ce se vede.`;

const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    este_chestionar: { type: "boolean", description: "Documentul este chestionarul completat de un părinte." },
    motiv: { type: "string", description: "Dacă nu e chestionar: ce se vede, pe scurt. Altfel șir gol." },
    nume_parinte: { type: "string" },
    telefon: { type: "string", description: "Numărul așa cum e scris, cu cifrele citite." },
    nume_copil: { type: "string" },
    varsta_copil: { type: "string" },
    ingrijorare: { type: "string", description: "Ce îl îngrijorează pe părinte (somn, mâncare, ecrane, școală...)." },
    de_unde_a_aflat: { type: "string" },
  },
  required: ["este_chestionar", "motiv", ...QUESTIONNAIRE_FIELDS],
  additionalProperties: false,
} as const;

function cleanField(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export async function recognizeQuestionnaire(bytes: Buffer, mimeType: DocumentMimeType): Promise<RecognitionResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { status: "not_configured" };

  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  const data = bytes.toString("base64");
  const documentBlock: Anthropic.Beta.BetaContentBlockParam =
    mimeType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
      : { type: "image", source: { type: "base64", media_type: mimeType, data } };

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 1024,
      // Doar copiem text de pe foaie: fără gândire extinsă, ca să fie rapid și ieftin.
      thinking: { type: "between_tools" },
      // Dacă filtrele de siguranță ale modelului refuză din greșeală, cererea trece pe alt model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [documentBlock, { type: "text", text: "Scoate câmpurile din acest chestionar." }],
        },
      ],
    });

    if (response.stop_reason !== "end_turn") {
      console.error("[documente] Răspuns neterminat de la Claude:", response.stop_reason, response.stop_details);
      return { status: "error" };
    }

    const text = response.content.find((block) => block.type === "text");
    if (!text || text.type !== "text") {
      console.error("[documente] Răspunsul nu conține text.");
      return { status: "error" };
    }

    const parsed: Record<string, unknown> = JSON.parse(text.text);
    if (parsed.este_chestionar !== true) {
      console.info("[documente] Nu e chestionar:", cleanField(parsed.motiv, 300));
      return { status: "not_questionnaire" };
    }

    const fields = { ...EMPTY_QUESTIONNAIRE };
    for (const field of QUESTIONNAIRE_FIELDS) {
      fields[field] = cleanField(parsed[field], QUESTIONNAIRE_LIMITS[field]);
    }
    return { status: "ok", fields };
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError) {
      console.error("[documente] Claude API e ocupat:", error.status, error.message);
      return { status: "busy" };
    }
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      console.error("[documente] Cheia ANTHROPIC_API_KEY nu e acceptată:", error.status, error.message);
    } else if (error instanceof Anthropic.APIConnectionError) {
      console.error("[documente] Nu am putut ajunge la Claude API:", error.message);
    } else if (error instanceof Anthropic.APIError) {
      console.error("[documente] Eroare Claude API:", error.status, error.message);
    } else {
      console.error("[documente] Eroare la recunoaștere:", error);
    }
    return { status: "error" };
  }
}
