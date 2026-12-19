import { randomInt, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { buildImagePrompt, generateImage } from "@/lib/image-generation";
import { describeError } from "@/lib/log";
import {
  MINIAPP_IMAGE_PROMPT_MAX,
  MINIAPP_IMAGE_PROMPT_MIN,
  MINIAPP_IMAGES_PER_DAY,
  isMiniAppImageStyle,
  type MiniAppImageResponse,
} from "@/lib/miniapp";
import { imageSlotReply } from "@/lib/miniapp-limit";
import { isPromptAllowed } from "@/lib/prompt-filter";
import {
  IMAGES_BUCKET,
  claimMiniAppSlot,
  countRecentImages,
  finishImageSlot,
  loadUserImages,
} from "@/lib/miniapp-server";
import { createSupabaseSecretClient } from "@/lib/supabase/secret";
import { getTelegramUser } from "@/lib/telegram-webapp";

/** Generarea durează de obicei 5–20 de secunde; cu reîncercări, îi lăsăm funcției până la două minute. */
export const maxDuration = 120;

const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

/**
 * Mini App: generează o ilustrație pentru copil.
 * 1) utilizatorul se ia DOAR din initData verificat; 2) limita se rezervă atomic înainte de generare (claim_miniapp_slot);
 * 3) modelul e apelat de pe server; 4) imaginea se salvează în Storage (privat) și în istoria lui.
 */
export async function POST(request: Request) {
  const reply = (body: MiniAppImageResponse, status: number) =>
    NextResponse.json(body, {
      status,
      headers: { "Cache-Control": "no-store" },
    });

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return reply({ ok: false, error: "validation" }, 400);
  }
  if (!raw || typeof raw !== "object") return reply({ ok: false, error: "validation" }, 400);

  const user = getTelegramUser(raw.initData);
  if (!user) return reply({ ok: false, error: "unauthorized" }, 401);

  const description = typeof raw.prompt === "string" ? raw.prompt.replace(/\s+/g, " ").trim() : "";
  const style = raw.style;
  if (
    !isMiniAppImageStyle(style) ||
    description.length < MINIAPP_IMAGE_PROMPT_MIN ||
    description.length > MINIAPP_IMAGE_PROMPT_MAX
  ) {
    return reply({ ok: false, error: "validation" }, 422);
  }
  // Cuvinte nepotrivite pentru ilustrații de copii: refuzăm înainte de limită și de model (L6).
  if (!isPromptAllowed(description)) return reply({ ok: false, error: "blocked" }, 422);

  const supabase = createSupabaseSecretClient();
  if (!supabase) return reply({ ok: false, error: "server" }, 503);

  // Limita se verifică și locul se REZERVĂ (atomic, în Postgres) ÎNAINTE de a chema modelul:
  // 3 reușite și 6 încercări pe zi, o singură generare în curs, 40 de încercări pe zi pentru tot site-ul.
  const claim = await claimMiniAppSlot("image", user.id);
  if (claim.error) {
    console.error("[imagini] Eroare la verificarea limitei:", describeError(claim.error));
    return reply({ ok: false, error: "server" }, 503);
  }
  const slot = imageSlotReply(claim.data);
  if (!slot.ok) {
    if (slot.status === 503) {
      console.error("[imagini] Răspuns neașteptat de la limită.");
      return reply({ ok: false, error: "server" }, 503);
    }
    const usedNow = await countRecentImages(user.id);
    const imagesLeft = usedNow === null ? 0 : Math.max(0, MINIAPP_IMAGES_PER_DAY - usedNow);
    return reply({ ok: false, error: slot.error, imagesLeft }, 429);
  }

  const used = (await countRecentImages(user.id)) ?? 0;
  const image = await generateImage(buildImagePrompt(description, style), randomInt(1, 2_000_000_000));
  if (!image) {
    await finishImageSlot(slot.slotId, false);
    return reply(
      {
        ok: false,
        error: "generation",
        imagesLeft: Math.max(0, MINIAPP_IMAGES_PER_DAY - used),
      },
      502,
    );
  }

  const path = `${user.id}/${randomUUID()}.${EXTENSIONS[image.contentType]}`;
  const { error: uploadError } = await supabase.storage.from(IMAGES_BUCKET).upload(path, image.bytes, {
    contentType: image.contentType,
    upsert: false,
  });
  if (uploadError) {
    console.error("[imagini] Eroare la salvarea fișierului:", describeError(uploadError));
    await finishImageSlot(slot.slotId, false);
    return reply({ ok: false, error: "server" }, 500);
  }

  const { error: insertError } = await supabase.from("image_generations").insert({
    telegram_user_id: user.id,
    prompt: description,
    style,
    storage_path: path,
  });
  if (insertError) {
    console.error("[imagini] Eroare la salvarea în istorie:", describeError(insertError));
    await supabase.storage.from(IMAGES_BUCKET).remove([path]);
    await finishImageSlot(slot.slotId, false);
    return reply({ ok: false, error: "server" }, 500);
  }
  await finishImageSlot(slot.slotId, true);

  const images = (await loadUserImages(user.id)) ?? [];
  const created = images[0]; // cea mai nouă
  if (!created) return reply({ ok: false, error: "server" }, 500);

  return reply(
    {
      ok: true,
      image: created,
      images,
      imagesLeft: Math.max(0, MINIAPP_IMAGES_PER_DAY - used - 1),
    },
    201,
  );
}
