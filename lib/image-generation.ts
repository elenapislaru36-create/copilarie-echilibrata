import { describeError } from "./log";
import type { MiniAppImageStyle } from "./miniapp";

/*
 * Generarea ilustrațiilor (doar pe server). Model gratuit, apelat prin API din serverul nostru:
 * Pollinations (https://pollinations.ai) — fără card și fără cheie obligatorie.
 * Dacă în Vercel e setat POLLINATIONS_TOKEN (cont gratuit), îl trimitem: limite mai mari, fără logo.
 */

const ENDPOINT = "https://image.pollinations.ai/prompt/";
const SIZE = 768;
/** Cât așteptăm în total (cu tot cu reîncercări); funcția are maxDuration 120 s. */
const TOTAL_MS = 110_000;
const MAX_BYTES = 4 * 1024 * 1024;

/** Stilul se adaugă de server (în engleză, așa îl înțelege cel mai bine modelul). */
const STYLE_PROMPTS: Record<MiniAppImageStyle, string> = {
  watercolor: "soft watercolor children's book illustration, warm gentle colors, cozy",
  coloring: "black and white coloring page for kids, clean thick outlines, no shading, white background",
  cartoon: "friendly cartoon illustration for children, bright cheerful colors, simple shapes",
};
const SAFE_SUFFIX = "wholesome, child-friendly, no text";

export function buildImagePrompt(description: string, style: MiniAppImageStyle): string {
  return `${description.trim()}. ${STYLE_PROMPTS[style]}, ${SAFE_SUFFIX}`;
}

export type GeneratedImage = {
  bytes: Uint8Array;
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

/** Întoarce imaginea sau null dacă serviciul nu a răspuns cu o imagine bună (eroarea se scrie în log). */
export async function generateImage(prompt: string, seed: number): Promise<GeneratedImage | null> {
  const params = new URLSearchParams({
    width: String(SIZE),
    height: String(SIZE),
    seed: String(seed),
    nologo: "true",
    safe: "true",
    private: "true",
  });
  const token = process.env.POLLINATIONS_TOKEN;
  const url = `${ENDPOINT}${encodeURIComponent(prompt)}?${params}`;
  const deadline = Date.now() + TOTAL_MS;

  // Varianta gratuită dă o imagine la ~45 s pentru fiecare IP, iar serverele Vercel sunt folosite în comun.
  // Când Pollinations spune „mai așteptați” (402/429/503 cu Retry-After), așteptăm noi și reîncercăm,
  // cât încape în timpul funcției, în loc să-i arătăm părintelui o eroare.
  for (let attempt = 1; ; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining < 5_000) return null;
    try {
      const response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        signal: AbortSignal.timeout(remaining),
        cache: "no-store",
      });
      const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim();

      if ([402, 429, 503].includes(response.status)) {
        const waitMs = (Number(response.headers.get("retry-after")) || 10) * 1000 + 1_000;
        console.warn("[imagini] Pollinations ocupat:", response.status, "încercarea", attempt, "aștept", waitMs, "ms");
        await response.body?.cancel();
        if (Date.now() + waitMs > deadline - 8_000) return null;
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        continue;
      }
      if (!response.ok || !["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
        console.error("[imagini] Răspuns neașteptat de la Pollinations:", response.status, contentType);
        return null;
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength < 1000 || bytes.byteLength > MAX_BYTES) {
        console.error("[imagini] Mărime neașteptată a imaginii:", bytes.byteLength);
        return null;
      }
      return { bytes, contentType: contentType as GeneratedImage["contentType"] };
    } catch (error) {
      console.error("[imagini] Eroare la generare:", describeError(error));
      return null;
    }
  }
}
