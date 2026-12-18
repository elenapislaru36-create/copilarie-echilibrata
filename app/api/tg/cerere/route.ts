import { NextResponse } from "next/server";
import { formatDateTime } from "@/lib/datetime";
import { escapeHtml } from "@/lib/escape-html";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { describeError } from "@/lib/log";
import {
  MINIAPP_COMMENT_MAX,
  isMiniAppAge,
  isMiniAppTopic,
  type MiniAppSubmitResponse,
} from "@/lib/miniapp";
import { requestSlotReply } from "@/lib/miniapp-limit";
import { claimMiniAppSlot, loadUserRequests } from "@/lib/miniapp-server";
import { validateField } from "@/lib/requests";
import { getSiteOrigin } from "@/lib/site-url";
import { createSupabaseSecretClient } from "@/lib/supabase/secret";
import { sendTelegramMessage } from "@/lib/telegram";
import { getTelegramUser, telegramDisplayName } from "@/lib/telegram-webapp";

/**
 * Mini App: cererea părintelui. Utilizatorul se ia DOAR din initData verificat pe server
 * (numele, id-ul și username-ul din Telegram), nu din ce trimite formularul.
 * Cererea intră în CRM ca client nou, etapa „Nou”, sursa „Telegram”.
 */
export async function POST(request: Request) {
  const reply = (body: MiniAppSubmitResponse, status: number) =>
    NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return reply({ ok: false, error: "validation" }, 400);
  }
  if (!raw || typeof raw !== "object") return reply({ ok: false, error: "validation" }, 400);

  const user = getTelegramUser(raw.initData);
  if (!user) return reply({ ok: false, error: "unauthorized" }, 401);

  // Câmpurile formularului
  const fields: NonNullable<Extract<MiniAppSubmitResponse, { ok: false }>["fields"]> = {};
  const age = raw.age;
  const topic = raw.topic;
  const phone = typeof raw.phone === "string" ? raw.phone.replace(/\s+/g, " ").trim() : "";
  const comment = typeof raw.comment === "string" ? raw.comment.trim() : "";
  if (!isMiniAppAge(age)) fields.age = "required";
  if (!isMiniAppTopic(topic)) fields.topic = "required";
  if (phone) {
    const phoneError = validateField("phone", phone);
    if (phoneError) fields.phone = phoneError;
  }
  if (comment.length > MINIAPP_COMMENT_MAX) fields.comment = "tooLong";
  if (Object.keys(fields).length > 0 || !isMiniAppAge(age) || !isMiniAppTopic(topic)) {
    return reply({ ok: false, error: "validation", fields }, 422);
  }

  const supabase = createSupabaseSecretClient();
  if (!supabase) {
    console.error("[mini-app] Supabase nu este configurat (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY).");
    return reply({ ok: false, error: "server" }, 503);
  }

  // Limita (atomic, în Postgres): cel mult o cerere la 2 minute și 5 pe zi pentru același
  // utilizator Telegram, cel mult 50 pe zi pentru tot Mini App-ul. Cererile simultane nu trec toate.
  const slot = await claimMiniAppSlot("request", user.id);
  if (slot.error) {
    console.error("[mini-app] Eroare la verificarea limitei:", describeError(slot.error));
    return reply({ ok: false, error: "server" }, 503);
  }
  const refused = requestSlotReply(slot.data);
  if (refused) {
    if (refused.status === 503) console.error("[mini-app] Răspuns neașteptat de la limită.");
    return reply({ ok: false, error: refused.error }, refused.status);
  }

  const { miniApp } = getDictionary(defaultLocale);
  const ageLabel = miniApp.ages[age];
  const topicLabel = miniApp.topics[topic];
  const message = [
    `${miniApp.summary.age}: ${ageLabel}`,
    `${miniApp.summary.topic}: ${topicLabel}`,
    ...(comment ? [`${miniApp.summary.comment}: ${comment}`] : []),
  ].join("\n");

  const name = telegramDisplayName(user);
  const { data: client, error } = await supabase
    .from("clients")
    .insert({
      name,
      phone: phone || null,
      source: "telegram",
      stage: "new",
      message,
      telegram_user_id: user.id,
      telegram_username: user.username,
    })
    .select("id, created_at")
    .single();

  if (error || !client) {
    console.error("[mini-app] Eroare la salvarea cererii:", describeError(error));
    return reply({ ok: false, error: "server" }, 500);
  }

  // Notificare pentru proprietar, ca la cererile de pe site. O eroare aici nu pierde cererea.
  const adminUrl = `${getSiteOrigin(request)}/admin/crm/${client.id}`;
  await sendTelegramMessage(
    [
      "📱 <b>Cerere nouă din Telegram Mini App</b>",
      "",
      `<b>Nume:</b> ${escapeHtml(name)}${user.username ? ` (@${escapeHtml(user.username)})` : ""}`,
      `<b>Telefon:</b> ${escapeHtml(phone || "—")}`,
      `<b>${escapeHtml(miniApp.summary.age)}:</b> ${escapeHtml(ageLabel)}`,
      `<b>${escapeHtml(miniApp.summary.topic)}:</b> ${escapeHtml(topicLabel)}`,
      ...(comment ? [`<b>${escapeHtml(miniApp.summary.comment)}:</b> ${escapeHtml(comment)}`] : []),
      "",
      `<b>Primită:</b> ${formatDateTime(client.created_at as string)}`,
      "",
      `<a href="${escapeHtml(adminUrl)}">Deschide în CRM</a>`,
    ].join("\n"),
  );

  return reply({ ok: true, requests: (await loadUserRequests(user.id)) ?? [] }, 201);
}
