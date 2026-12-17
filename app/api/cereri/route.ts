import { NextResponse } from "next/server";
import { describeError } from "@/lib/log";
import { normalizeRequest, validateRequest, type SubmitResponse } from "@/lib/requests";
import { getSiteOrigin } from "@/lib/site-url";
import { createSupabaseSecretClient } from "@/lib/supabase/secret";
import { formatRequestMessage, sendTelegramMessage } from "@/lib/telegram";

/** Primește o cerere din formularul de pe site, o salvează și anunță pe Telegram. */
export async function POST(request: Request) {
  const reply = (body: SubmitResponse, status: number) => NextResponse.json(body, { status });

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
  if (!supabase) {
    console.error("[cereri] Supabase nu este configurat (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY).");
    return reply({ ok: false, error: "not_configured" }, 503);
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
