import { isClientStage } from "./crm";
import { describeError } from "./log";
import {
  MINIAPP_IMAGES_PER_DAY,
  isMiniAppImageStyle,
  type MiniAppImage,
  type MiniAppImageStyle,
  type MiniAppRequest,
} from "./miniapp";
import { createSupabaseSecretClient } from "./supabase/secret";

/*
 * Mini App, partea de server: citește DOAR cererile utilizatorului Telegram verificat.
 * Folosește cheia secretă Supabase (tabelul clients e închis pentru vizitatori prin RLS),
 * deci filtrul pe telegram_user_id de aici este cel care desparte datele utilizatorilor.
 */

export async function loadUserRequests(telegramUserId: number): Promise<MiniAppRequest[] | null> {
  const supabase = createSupabaseSecretClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("clients")
    .select("id, created_at, stage, message")
    .eq("source", "telegram")
    .eq("telegram_user_id", telegramUserId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("[mini-app] Eroare la citirea cererilor:", describeError(error));
    return null;
  }

  return (data ?? []).flatMap((row) =>
    isClientStage(row.stage)
      ? [
          {
            id: row.id as string,
            createdAt: row.created_at as string,
            stage: row.stage,
            summary: String(row.message ?? "")
              .split("\n")
              .slice(0, 2)
              .map((line) => line.replace(/^[^:]+:\s*/, ""))
              .join(" · "),
          },
        ]
      : [],
  );
}

/* ───────────── Limite atomice (M2, WB1) ───────────── */

/**
 * Verifică limita și rezervă locul dintr-o singură mișcare, în Postgres (claim_miniapp_slot).
 * Răspunsul ({ result, slot_id }) se citește cu requestSlotReply / imageSlotReply din lib/miniapp-limit.
 */
export async function claimMiniAppSlot(
  kind: "request" | "image",
  telegramUserId: number,
): Promise<{ data: unknown; error: unknown }> {
  const supabase = createSupabaseSecretClient();
  if (!supabase) return { data: null, error: new Error("Supabase nu este configurat") };
  const { data, error } = await supabase.rpc("claim_miniapp_slot", { p_kind: kind, p_user: telegramUserId });
  return { data, error };
}

/** Închide rezervarea unei ilustrații: reușită sau eșuată. O eroare aici doar se notează în jurnal. */
export async function finishImageSlot(slotId: number, ok: boolean): Promise<void> {
  const supabase = createSupabaseSecretClient();
  if (!supabase) return;
  const { error } = await supabase.rpc("finish_miniapp_slot", { p_id: slotId, p_ok: ok });
  if (error) console.error("[imagini] Eroare la închiderea rezervării:", describeError(error));
}

/* ───────────── Ilustrații (punctul 6) ───────────── */

export const IMAGES_BUCKET = "ilustratii";
const IMAGE_URL_TTL_SECONDS = 60 * 60;

/** Câte ilustrații a generat utilizatorul în ultimele 24 de ore (null = eroare). */
export async function countRecentImages(telegramUserId: number): Promise<number | null> {
  const supabase = createSupabaseSecretClient();
  if (!supabase) return null;
  const { count, error } = await supabase
    .from("image_generations")
    .select("id", { count: "exact", head: true })
    .eq("telegram_user_id", telegramUserId)
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
  if (error) {
    console.error("[imagini] Eroare la numărarea ilustrațiilor:", describeError(error));
    return null;
  }
  return count ?? 0;
}

/** Istoria ilustrațiilor utilizatorului (ultimele 12), cu linkuri semnate valabile o oră. */
export async function loadUserImages(telegramUserId: number): Promise<MiniAppImage[] | null> {
  const supabase = createSupabaseSecretClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("image_generations")
    .select("id, created_at, prompt, style, storage_path")
    .eq("telegram_user_id", telegramUserId)
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) {
    console.error("[imagini] Eroare la citirea istoriei:", describeError(error));
    return null;
  }
  const rows = (data ?? []).filter((row) => isMiniAppImageStyle(row.style));
  if (rows.length === 0) return [];

  const { data: signed } = await supabase.storage.from(IMAGES_BUCKET).createSignedUrls(
    rows.map((row) => row.storage_path as string),
    IMAGE_URL_TTL_SECONDS,
  );
  const urls = new Map((signed ?? []).map((item) => [item.path, item.signedUrl]));

  return rows.map((row) => ({
    id: row.id as string,
    createdAt: row.created_at as string,
    prompt: row.prompt as string,
    style: row.style as MiniAppImageStyle,
    url: urls.get(row.storage_path as string) ?? null,
  }));
}

/** Istoria și câte mai poate genera azi. Dacă tabelul lipsește sau dă eroare: listă goală, fără să strice Mini App. */
export async function loadImagesState(telegramUserId: number): Promise<{ images: MiniAppImage[]; imagesLeft: number }> {
  const [images, used] = await Promise.all([loadUserImages(telegramUserId), countRecentImages(telegramUserId)]);
  return {
    images: images ?? [],
    imagesLeft: used === null ? 0 : Math.max(0, MINIAPP_IMAGES_PER_DAY - used),
  };
}
