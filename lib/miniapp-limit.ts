/*
 * Citirea răspunsului funcției Postgres claim_miniapp_slot (limitele din Mini App).
 * Funcția întoarce un obiect jsonb { result, slot_id }. Orice altă formă înseamnă
 * „nu știm sigur”, deci răspundem 503 și nu salvăm / nu generăm nimic (fail-closed).
 * Fără importuri, ca testele să le poată încărca direct cu Node.
 */

export type RequestSlotError = "too_soon" | "daily_limit" | "global_limit";
export type ImageSlotError = "busy" | "daily_limit" | "attempts" | "global_limit";

const REQUEST_ERRORS: readonly string[] = ["too_soon", "daily_limit", "global_limit"];
const IMAGE_ERRORS: readonly string[] = ["busy", "daily_limit", "attempts", "global_limit"];

function slotResult(data: unknown): { result: string; slotId: unknown } | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const { result, slot_id } = data as { result?: unknown; slot_id?: unknown };
  return typeof result === "string" ? { result, slotId: slot_id } : null;
}

/** Cererea din Mini App: null = locul e rezervat, se poate salva; altfel răspunsul de trimis. */
export function requestSlotReply(
  data: unknown,
): null | { status: 429; error: RequestSlotError } | { status: 503; error: "server" } {
  const slot = slotResult(data);
  if (slot?.result === "ok") return null;
  if (slot && REQUEST_ERRORS.includes(slot.result)) {
    return { status: 429, error: slot.result as RequestSlotError };
  }
  return { status: 503, error: "server" };
}

/** Ilustrația: locul rezervat (cu id-ul lui, ca să-l închidem la sfârșit) sau răspunsul de trimis. */
export function imageSlotReply(
  data: unknown,
):
  | { ok: true; slotId: number }
  | { ok: false; status: 429; error: ImageSlotError }
  | { ok: false; status: 503; error: "server" } {
  const slot = slotResult(data);
  if (slot?.result === "ok") {
    const id = slot.slotId;
    if (typeof id === "number" && Number.isSafeInteger(id) && id > 0) return { ok: true, slotId: id };
    return { ok: false, status: 503, error: "server" };
  }
  if (slot && IMAGE_ERRORS.includes(slot.result)) {
    return { ok: false, status: 429, error: slot.result as ImageSlotError };
  }
  return { ok: false, status: 503, error: "server" };
}
