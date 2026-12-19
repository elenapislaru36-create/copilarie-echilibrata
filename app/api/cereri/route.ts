import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { describeError } from "@/lib/log";
import { clientIp, formSlotReply, isJsonContentType } from "@/lib/request-limit";
import { normalizeRequest, validateRequest, type SubmitResponse } from "@/lib/requests";
import { getSiteOrigin } from "@/lib/site-url";
import { createSupabaseSecretClient } from "@/lib/supabase/secret";
import { formatRequestMessage, sendTelegramMessage } from "@/lib/telegram";

/** Primește o cerere din formularul de pe site, o salvează și anunță pe Telegram. */
export async function POST(request: Request) {
  const reply = (body: SubmitResponse, status: number) => NextResponse.json(body, { status });

  // Doar JSON: o cerere „simplă” de pe alt site (text/plain, formular) nu trece fără verificarea CORS.
  if (!isJsonContentType(request.headers.get("content-type"))) {
    return reply({ ok: false, error: "bad_request" }, 415);
  }

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return reply({ ok: false, error: "bad_request" }, 400);
  }
  if (!raw || typeof raw !== "object") return reply({ ok: false, error: "bad_request" }, 400);

  // Câmp-capcană ascuns: oamenii nu îl văd, roboții de spam îl completează.
  if (typeof raw.website === "string" && raw.website.trim() !== "") {
    return reply({ ok: true }, 201);
  }

  const input = normalizeRequest(raw);
  const errors = validateRequest(input);
  if (Object.keys(errors).length > 0) {
    return reply({ ok: false, error: "validation", errors }, 422);
  }

  const supabase = createSupabaseSecretClient();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabase || !secretKey) {
    console.error("[cereri] Supabase nu este configurat (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY).");
    return reply({ ok: false, error: "not_configured" }, 503);
  }

  // Limită: câte cereri a trimis acest vizitator și tot site-ul (atomic, în Postgres).
  // În bază ajunge doar amprenta HMAC a IP-ului, nu IP-ul.
  const ipHash = createHmac("sha256", secretKey)
    .update(`cereri-limita:${clientIp(request.headers)}`)
    .digest("hex");
  const { data: slot, error: slotError } = await supabase.rpc("claim_request_slot", { p_ip_hash: ipHash });
  if (slotError) {
    console.error("[cereri] Eroare la verificarea limitei:", describeError(slotError));
    return reply({ ok: false, error: "server" }, 503);
  }
  const refused = formSlotReply(slot);
  if (refused) {
    if (refused.status === 503) console.error("[cereri] Răspuns neașteptat de la limită:", typeof slot);
    if (refused.alert) {
      // Prima atingere a plafonului zilnic: proprietara află imediat (posibil atac sau o zi foarte aglomerată).
      const sent = await sendTelegramMessage(
        "⚠️ Formularul de pe site a atins limita zilnică (300 de cereri în 24 de ore). Cererile noi sunt refuzate până scade numărul. Verificați cererile din CRM: dacă sunt false, poate fi un atac.",
      );
      if (!sent) {
        console.error("[cereri] Alerta de plafon nu a fost trimisă în Telegram; o eliberez pentru reîncercare.");
        const { error: releaseError } = await supabase.rpc("release_request_alert");
        if (releaseError) console.error("[cereri] Eroare la eliberarea alertei:", describeError(releaseError));
      }
    }
    return reply({ ok: false, error: refused.error }, refused.status);
  }

  const { data, error } = await supabase
    .from("requests")
    .insert({ name: input.name, phone: input.phone, comment: input.comment })
    .select("id, created_at")
    .single();

  if (error || !data) {
    console.error("[cereri] Eroare la salvare:", describeError(error));
    return reply({ ok: false, error: "server" }, 500);
  }

  const adminUrl = `${getSiteOrigin(request)}/admin/cereri/${data.id}`;
  await sendTelegramMessage(formatRequestMessage({ ...input, createdAt: data.created_at }, adminUrl));

  return reply({ ok: true }, 201);
}
