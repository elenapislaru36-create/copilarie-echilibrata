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
import { IMAGES_BUCKET, countRecentImages, loadUserImages } from "@/lib/miniapp-server";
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
 * 1) utilizatorul se ia DOAR din initData verificat; 2) limita: 3 în 24 de ore pentru fiecare utilizator;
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

  const supabase = createSupabaseSecretClient();
  if (!supabase) return reply({ ok: false, error: "server" }, 503);

  // Limita se verifică ÎNAINTE de a chema modelul, ca să nu consumăm nimic peste ea.
  const used = await countRecentImages(user.id);
  if (used === null) return reply({ ok: false, error: "server" }, 500);
  if (used >= MINIAPP_IMAGES_PER_DAY) return reply({ ok: false, error: "daily_limit", imagesLeft: 0 }, 429);

  const image = await generateImage(buildImagePrompt(description, style), randomInt(1, 2_000_000_000));
  if (!image)
    return reply(
      {
        ok: false,
        error: "generation",
        imagesLeft: MINIAPP_IMAGES_PER_DAY - used,
      },
      502,
    );

  const path = `${user.id}/${randomUUID()}.${EXTENSIONS[image.contentType]}`;
  const { error: uploadError } = await supabase.storage.from(IMAGES_BUCKET).upload(path, image.bytes, {
    contentType: image.contentType,
    upsert: false,
  });
  if (uploadError) {
    console.error("[imagini] Eroare la salvarea fișierului:", describeError(uploadError));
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
    return reply({ ok: false, error: "server" }, 500);
  }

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
