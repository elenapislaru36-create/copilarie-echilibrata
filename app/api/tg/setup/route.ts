import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { describeError } from "@/lib/log";
import { getSiteOrigin } from "@/lib/site-url";

/**
 * Leagă Mini App de bot: pune butonul de meniu „Cerere” care deschide /tg.
 * Face același lucru ca @BotFather → Bot Settings → Menu Button, dar din site,
 * cu tokenul din variabilele de mediu (nu apare nicăieri în răspuns).
 * Butonul se pune implicit pentru toți utilizatorii și, separat, pentru chatul proprietarului
 * (TELEGRAM_CHAT_ID), ca să apară sigur acolo. Răspunsul arată exact ce a spus Telegram.
 * Doar pentru administratorul logat; POST, ca să nu se poată declanșa printr-un simplu link.
 */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session.status !== "admin") return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return NextResponse.json({ ok: false, error: "no_token" }, { status: 503 });
  const ownerChatId = process.env.TELEGRAM_CHAT_ID;

  // ?v=… se schimbă la fiecare publicare, ca Telegram să nu arate o copie veche a paginii din memoria lui.
  const version = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || String(Date.now());
  const url = `${getSiteOrigin(request)}/tg?v=${version}`;
  const menuButton = { type: "web_app", text: "Cerere", web_app: { url } };
  const call = async (method: string, body: Record<string, unknown>) => {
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
    const setDefault = await call("setChatMenuButton", { menu_button: menuButton });
    const setOwner = ownerChatId
      ? await call("setChatMenuButton", { chat_id: Number(ownerChatId), menu_button: menuButton })
      : null;
    const getDefault = await call("getChatMenuButton", {});
    const getOwner = ownerChatId ? await call("getChatMenuButton", { chat_id: Number(ownerChatId) }) : null;

    return NextResponse.json(
      {
        ok: setDefault.ok,
        bot: (me.result as { username?: string } | undefined)?.username ?? null,
        setDefault,
        setOwner,
        getDefault,
        getOwner,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[mini-app] Eroare la setarea butonului de meniu:", describeError(error));
    return NextResponse.json({ ok: false, error: "telegram" }, { status: 502 });
  }
}
