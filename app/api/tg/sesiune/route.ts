import { NextResponse } from "next/server";
import type { SessionResponse } from "@/lib/miniapp";
import { loadImagesState, loadUserRequests } from "@/lib/miniapp-server";
import { getTelegramUser } from "@/lib/telegram-webapp";

/**
 * Mini App: cine a deschis-o și ce cereri are. Răspunde DOAR dacă initData are semnătura
 * corectă de la Telegram; altfel (de ex. adresa deschisă într-un browser obișnuit) — 401, fără date.
 */
export async function POST(request: Request) {
  const reply = (body: SessionResponse, status: number) =>
    NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return reply({ ok: false, error: "unauthorized" }, 401);
  }

  const user = getTelegramUser((raw as { initData?: unknown } | null)?.initData);
  if (!user) return reply({ ok: false, error: "unauthorized" }, 401);

  const [requests, imagesState] = await Promise.all([loadUserRequests(user.id), loadImagesState(user.id)]);
  if (!requests) return reply({ ok: false, error: "server" }, 500);

  return reply({ ok: true, firstName: user.firstName || user.username || "", requests, ...imagesState }, 200);
}
