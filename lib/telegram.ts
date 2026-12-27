import { formatDateTime } from "./datetime";
import { escapeHtml } from "./escape-html";
import { sendOutcome } from "./invoices";
import { describeError } from "./log";
import type { RequestInput } from "./requests";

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
    console.error("[telegram] Eroare la trimitere:", describeError(error));
    return false;
  }
}

/**
 * Trimite un fișier PDF unui utilizator al botului. `chatId` = id-ul Telegram al clientului, citit pe server.
 * Întoarce „unknown” când nu știm dacă a ajuns (timp expirat, răspuns neclar): atunci nu se retrimite singur.
 */
export async function sendTelegramDocument(
  chatId: number,
  file: { bytes: Buffer; name: string },
  caption: string,
): Promise<ReturnType<typeof sendOutcome>> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn("[telegram] TELEGRAM_BOT_TOKEN lipsește; factura nu a fost trimisă.");
    return "refused";
  }

  const body = new FormData();
  body.set("chat_id", String(chatId));
  body.set("caption", caption);
  body.set("document", new Blob([new Uint8Array(file.bytes)], { type: "application/pdf" }), file.name);

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(15_000),
    });
    const reply = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
    const outcome = sendOutcome({ status: response.status, ok: reply?.ok === true });
    if (outcome !== "sent") console.error("[telegram] Factura nu a fost confirmată:", response.status, reply?.description ?? "");
    return outcome;
  } catch (error) {
    console.error("[telegram] Eroare la trimiterea facturii:", describeError(error));
    return sendOutcome(null);
  }
}
