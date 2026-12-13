import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";

/**
 * Leagă Mini App de bot: pune butonul de meniu „Cerere” care deschide /tg.
 * Face același lucru ca @BotFather → Bot Settings → Menu Button, dar din site,
 * cu tokenul din variabilele de mediu (nu apare nicăieri în răspuns).
 * Doar pentru administratorul logat; POST, ca să nu se poată declanșa printr-un simplu link.
 */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session.status !== "admin") return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return NextResponse.json({ ok: false, error: "no_token" }, { status: 503 });

  const url = `${new URL(request.url).origin}/tg`;
  const call = async (method: string, body: unknown) => {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    return (await response.json()) as { ok: boolean; result?: unknown; description?: string };
  };

  try {
    const me = await call("getMe", {});
    const set = await call("setChatMenuButton", {
      menu_button: { type: "web_app", text: "Cerere", web_app: { url } },
    });
    const check = await call("getChatMenuButton", {});
    return NextResponse.json(
      {
        ok: set.ok,
        bot: (me.result as { username?: string } | undefined)?.username ?? null,
        menuButton: check.result ?? null,
        error: set.ok ? undefined : set.description,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[mini-app] Eroare la setarea butonului de meniu:", error);
    return NextResponse.json({ ok: false, error: "telegram" }, { status: 502 });
  }
}
