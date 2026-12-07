import { formatDateTime } from "./datetime";
import type { RequestInput } from "./requests";

/** Escapează textul pentru modul HTML al Telegram. */
function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function formatRequestMessage(request: RequestInput & { createdAt: string }, adminUrl?: string): string {
  const lines = [
    "🌱 <b>Cerere nouă de pe site</b>",
    "",
    `<b>Nume:</b> ${escapeHtml(request.name)}`,
    `<b>Telefon:</b> ${escapeHtml(request.phone)}`,
    `<b>Comentariu:</b> ${escapeHtml(request.comment)}`,
    "",
    `<b>Primită:</b> ${formatDateTime(request.createdAt)}`,
    "<b>Status:</b> nouă",
  ];
  if (adminUrl) lines.push("", `<a href="${escapeHtml(adminUrl)}">Deschide în panoul admin</a>`);
  return lines.join("\n");
}

/**
 * Trimite un mesaj botului de Telegram al proprietarului.
 * Tokenul și chat_id stau în variabilele de mediu (setările Vercel).
 * Întoarce false fără să arunce eroare, ca o problemă la Telegram să nu
 * piardă cererea deja salvată.
 */
export async function sendTelegramMessage(text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.warn("[telegram] TELEGRAM_BOT_TOKEN sau TELEGRAM_CHAT_ID lipsesc; mesajul nu a fost trimis.");
    return false;
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error("[telegram] Eroare la trimitere:", response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("[telegram] Eroare la trimitere:", error);
    return false;
  }
}
