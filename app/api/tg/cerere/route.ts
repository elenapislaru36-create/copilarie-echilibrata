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
import { loadUserRequests } from "@/lib/miniapp-server";
import { validateField } from "@/lib/requests";
import { getSiteOrigin } from "@/lib/site-url";
import { createSupabaseSecretClient } from "@/lib/supabase/secret";
import { sendTelegramMessage } from "@/lib/telegram";
import { getTelegramUser, telegramDisplayName } from "@/lib/telegram-webapp";

/** Cel puțin atât între două cereri ale aceluiași utilizator, și cel mult atâtea pe zi (contra spamului). */
const MIN_GAP_MS = 2 * 60 * 1000;
const MAX_PER_DAY = 5;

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

  // Limita: nu mai des de o dată la 2 minute și cel mult 5 pe zi pentru același utilizator Telegram.
  const { data: recent, error: recentError } = await supabase
    .from("clients")
    .select("created_at")
    .eq("source", "telegram")
    .eq("telegram_user_id", user.id)
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false });
  if (recentError) {
    console.error("[mini-app] Eroare la verificarea limitei:", describeError(recentError));
    return reply({ ok: false, error: "server" }, 500);
  }
  if (recent && recent.length >= MAX_PER_DAY) return reply({ ok: false, error: "daily_limit" }, 429);
  if (recent?.[0] && Date.now() - new Date(recent[0].created_at as string).getTime() < MIN_GAP_MS) {
    return reply({ ok: false, error: "too_soon" }, 429);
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
