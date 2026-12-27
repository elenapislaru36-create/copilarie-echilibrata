import { NextResponse, after } from "next/server";
import { isBearerAuthorized } from "@/lib/bearer-auth";
import { formatDateTime } from "@/lib/datetime";
import { escapeHtml } from "@/lib/escape-html";
import { describeError } from "@/lib/log";
import { readBody } from "@/lib/read-body";
import { getSiteOrigin } from "@/lib/site-url";
import { createSupabaseSecretClient } from "@/lib/supabase/secret";
import { sendTelegramMessage } from "@/lib/telegram";
import { readVoiceRequest, voiceProblemReply, voiceReply, voiceServerError, type VoiceAnswer } from "@/lib/voice";

/*
 * Cererea lăsată prin asistentul vocal de pe site. O trimite ElevenLabs (unealta „lasa_cererea”),
 * cu antetul „Authorization: Bearer <VOICE_TOKEN>”. Fără VOICE_TOKEN pe server, adresa refuză pe toată lumea.
 */

const MAX_BODY_BYTES = 16 * 1024;

export async function POST(request: Request) {
  const reply = (body: VoiceAnswer | { error: string }, status: number) =>
    NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

  // Tokenul se verifică înaintea oricărui alt lucru: fără el nu citim corpul și nu atingem baza.
  if (!isBearerAuthorized(request.headers.get("authorization"), process.env.VOICE_TOKEN)) {
    return reply({ error: "unauthorized" }, 401);
  }

  const text = await readBody(request, MAX_BODY_BYTES);
  if (text === null) return reply({ error: "too_large" }, 413);

  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    // rămâne null: readVoiceRequest îl refuză
  }

  const parsed = readVoiceRequest(raw);
  if (!parsed.ok) {
    const problem = voiceProblemReply(parsed.problem);
    return reply(problem.body, problem.status);
  }

  const supabase = createSupabaseSecretClient();
  if (!supabase) {
    console.error("[voce] Supabase nu este configurat (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY).");
    return reply(voiceServerError.body, voiceServerError.status);
  }

  const { input, conversationId } = parsed;
  const { data, error } = await supabase.rpc("create_voice_client", {
    p_conversation_id: conversationId,
    p_name: input.name,
    p_phone: input.phone,
    p_message: input.comment,
  });
  if (error) {
    console.error("[voce] Eroare la salvare:", describeError(error));
    return reply(voiceServerError.body, voiceServerError.status);
  }

  const { status, body, created } = voiceReply(data);
  if (status === 503) console.error("[voce] Răspuns neașteptat de la create_voice_client:", typeof data);

  if (created) {
    const adminUrl = `${getSiteOrigin(request)}/admin/crm/${created.id}`;
    // După răspuns: părintele e încă în convorbire și nu trebuie să aștepte Telegramul.
    after(() =>
      sendTelegramMessage(
        [
          "🎙️ <b>Cerere nouă prin asistentul vocal</b>",
          "",
          `<b>Nume:</b> ${escapeHtml(input.name)}`,
          `<b>Telefon:</b> ${escapeHtml(input.phone)}`,
          `<b>Rezumat:</b> ${escapeHtml(input.comment)}`,
          "",
          `<b>Primită:</b> ${formatDateTime(created.createdAt)}`,
          "",
          `<a href="${escapeHtml(adminUrl)}">Deschide în CRM</a>`,
        ].join("\n"),
      ),
    );
  }

  return reply(body, status);
}
