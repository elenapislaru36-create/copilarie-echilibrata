import Anthropic from "@anthropic-ai/sdk";
import {
  EMPTY_QUESTIONNAIRE,
  QUESTIONNAIRE_FIELDS,
  QUESTIONNAIRE_LIMITS,
  type DocumentMimeType,
  type QuestionnaireValues,
} from "./documents";
import { describeError } from "./log";
import type { RecognitionProvider } from "./recognition-consent";

/*
 * Recunoașterea chestionarelor de hârtie. DOAR pe server: cheile nu ajung
 * niciodată în browser. Nu importați acest fișier în componente client.
 *
 * Două variante, alese după cheia din Vercel:
 *  - GEMINI_API_KEY    → Gemini API (Google AI Studio, nivel gratuit, fără card) — are prioritate;
 *  - ANTHROPIC_API_KEY → Claude API.
 */

const CLAUDE_MODEL = "claude-sonnet-5-5";

/*
 * Modelele Gemini încercate pe rând: dacă unul nu există sau nu are cotă gratuită
 * pe cheia noastră (404 / 429), trecem la următorul. GEMINI_MODEL din Vercel
 * poate pune alt model în față fără să schimbăm codul.
 */
const GEMINI_MODELS = [process.env.GEMINI_MODEL, "gemini-2.5-flash", "gemini-flash-latest"].filter(
  (model): model is string => Boolean(model),
);
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";

/** Furnizorul care ar primi fotografia acum (Gemini are prioritate), sau null dacă nu e configurat niciunul. */
export function getRecognitionProvider(): RecognitionProvider | null {
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  return null;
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

const USER_TEXT = "Scoate câmpurile din acest chestionar.";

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

/** Aceeași schemă în formatul Gemini (tipuri cu majuscule, fără additionalProperties). */
const GEMINI_SCHEMA = {
  type: "OBJECT",
  properties: Object.fromEntries(
    Object.entries(OUTPUT_SCHEMA.properties).map(([name, prop]) => [
      name,
      { type: prop.type.toUpperCase(), ...("description" in prop ? { description: prop.description } : {}) },
    ]),
  ),
  required: [...OUTPUT_SCHEMA.required],
  propertyOrdering: Object.keys(OUTPUT_SCHEMA.properties),
};

function cleanField(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

/** Transformă răspunsul JSON al modelului (oricare model) în rezultatul nostru. */
function toResult(json: string): RecognitionResult {
  const parsed: Record<string, unknown> = JSON.parse(json);
  if (parsed.este_chestionar !== true) {
    // Fără `motiv`: textul modelului poate conține un nume (de ex. de pe un act urcat din greșeală).
    console.info("[documente] Documentul nu e un chestionar completat.");
    return { status: "not_questionnaire" };
  }

  const fields = { ...EMPTY_QUESTIONNAIRE };
  for (const field of QUESTIONNAIRE_FIELDS) {
    fields[field] = cleanField(parsed[field], QUESTIONNAIRE_LIMITS[field]);
  }
  return { status: "ok", fields };
}

export async function recognizeQuestionnaire(bytes: Buffer, mimeType: DocumentMimeType): Promise<RecognitionResult> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) return recognizeWithGemini(geminiKey, bytes, mimeType);

  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (anthropicKey) return recognizeWithClaude(anthropicKey, bytes, mimeType);

  return { status: "not_configured" };
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; status?: string; message?: string };
};

async function recognizeWithGemini(
  apiKey: string,
  bytes: Buffer,
  mimeType: DocumentMimeType,
): Promise<RecognitionResult> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [
      {
        role: "user",
        parts: [{ inline_data: { mime_type: mimeType, data: bytes.toString("base64") } }, { text: USER_TEXT }],
      },
    ],
    generationConfig: { responseMimeType: "application/json", responseSchema: GEMINI_SCHEMA, temperature: 0 },
  });

  let busy = false;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(`${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        // Cheia merge în antet, nu în adresă, ca să nu apară în jurnale.
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body,
        signal: AbortSignal.timeout(60_000),
      });
      const data = (await response.json().catch(() => ({}))) as GeminiResponse;

      if (response.status === 404 || response.status === 429) {
        // Modelul nu există sau nu are cotă gratuită acum: încercăm următorul.
        console.warn(`[documente] Gemini ${model}:`, response.status, data.error?.message?.slice(0, 200));
        busy = busy || response.status === 429;
        continue;
      }
      if (response.status >= 500) {
        console.error(`[documente] Gemini ${model} e ocupat:`, response.status, data.error?.message?.slice(0, 200));
        busy = true;
        continue;
      }
      if (!response.ok) {
        console.error(`[documente] Eroare Gemini ${model}:`, response.status, data.error?.message?.slice(0, 300));
        return { status: "error" };
      }

      const candidate = data.candidates?.[0];
      const text = (candidate?.content?.parts ?? [])
        .filter((part) => part.text && !part.thought)
        .map((part) => part.text)
        .join("");
      if (!text || candidate?.finishReason !== "STOP") {
        console.error(
          `[documente] Răspuns neterminat de la Gemini ${model}:`,
          candidate?.finishReason ?? data.promptFeedback?.blockReason,
        );
        return { status: "error" };
      }

      return toResult(text);
    } catch (error) {
      console.error(`[documente] Nu am putut primi răspuns de la Gemini ${model}:`, describeError(error));
      busy = true;
    }
  }
  return busy ? { status: "busy" } : { status: "error" };
}

async function recognizeWithClaude(
  apiKey: string,
  bytes: Buffer,
  mimeType: DocumentMimeType,
): Promise<RecognitionResult> {
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  const data = bytes.toString("base64");
  const documentBlock: Anthropic.Beta.BetaContentBlockParam =
    mimeType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
      : { type: "image", source: { type: "base64", media_type: mimeType, data } };

  try {
    const response = await client.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      // Doar copiem text de pe foaie: fără gândire extinsă, ca să fie rapid și ieftin.
      thinking: { type: "between_tools" },
      // Dacă filtrele de siguranță ale modelului refuză din greșeală, cererea trece pe alt model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: [documentBlock, { type: "text", text: USER_TEXT }] }],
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

    return toResult(text.text);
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
      console.error("[documente] Eroare la recunoaștere:", describeError(error));
    }
    return { status: "error" };
  }
}
