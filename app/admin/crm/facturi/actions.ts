"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { UUID_PATTERN } from "@/lib/crm";
import { format } from "@/lib/format";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { getInvoicePdf } from "@/lib/invoice-store";
import {
  INVOICE_DUE_DAYS_MAX,
  ISSUER_FIELDS,
  ISSUER_LIMITS,
  SERVICE_NAME_MAX,
  SERVICE_NAME_MIN,
  formatDay,
  formatLei,
  invoiceNumber,
  parseInvoiceItems,
  parsePriceToBani,
  type SendOutcome,
} from "@/lib/invoices";
import { describeError } from "@/lib/log";
import { sendTelegramDocument } from "@/lib/telegram";

const collapse = (value: unknown) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

async function requireAdmin() {
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");
  return session;
}

/* ───────────── Datele emitentului ───────────── */

export type IssuerState = { result: "saved" | "incomplete" | "error" | null };

export async function saveIssuer(_prev: IssuerState, formData: FormData): Promise<IssuerState> {
  const session = await requireAdmin();
  const update: Record<string, string | boolean> = { is_demo: formData.get("is_demo") === "on" };
  for (const field of ISSUER_FIELDS) {
    const value = collapse(formData.get(field));
    if (!value || value.length > ISSUER_LIMITS[field]) return { result: "incomplete" };
    update[`issuer_${field}`] = value;
  }

  const { data, error } = await session.supabase.from("invoice_settings").update(update).eq("id", true).select("id");
  if (error || !data?.length) {
    console.error("[facturi] Eroare la salvarea emitentului:", describeError(error));
    return { result: "error" };
  }
  revalidatePath("/admin/facturi");
  return { result: "saved" };
}

/* ───────────── Serviciile ───────────── */

export type ServiceState = { result: "saved" | "name" | "price" | "error" | null };

function readService(formData: FormData): { name: string; price_bani: number } | "name" | "price" {
  const name = collapse(formData.get("name"));
  if (name.length < SERVICE_NAME_MIN || name.length > SERVICE_NAME_MAX) return "name";
  const price_bani = parsePriceToBani(formData.get("price"));
  return price_bani === null ? "price" : { name, price_bani };
}

export async function addService(_prev: ServiceState, formData: FormData): Promise<ServiceState> {
  const session = await requireAdmin();
  const service = readService(formData);
  if (typeof service === "string") return { result: service };

  const { error } = await session.supabase.from("services").insert(service);
  if (error) {
    console.error("[facturi] Eroare la adăugarea serviciului:", describeError(error));
    return { result: "error" };
  }
  revalidatePath("/admin/facturi");
  return { result: "saved" };
}

/** `intent`: „save” = numele și prețul; „on” / „off” = apare sau nu în lista de la emitere. */
export async function updateService(_prev: ServiceState, formData: FormData): Promise<ServiceState> {
  const session = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const intent = formData.get("intent");
  if (!UUID_PATTERN.test(id)) return { result: "error" };

  let update: { active: boolean } | { name: string; price_bani: number };
  if (intent === "on" || intent === "off") {
    update = { active: intent === "on" };
  } else {
    const service = readService(formData);
    if (typeof service === "string") return { result: service };
    update = service;
  }

  const { data, error } = await session.supabase.from("services").update(update).eq("id", id).select("id");
  if (error || !data?.length) {
    console.error("[facturi] Eroare la salvarea serviciului:", describeError(error));
    return { result: "error" };
  }
  revalidatePath("/admin/facturi");
  return { result: "saved" };
}

/* ───────────── Emiterea ───────────── */

const CREATE_RESULTS = ["ok", "conflict", "settings", "client", "items", "service", "price"] as const;
export type CreateInvoiceResult = (typeof CREATE_RESULTS)[number] | "error";

/**
 * `key` vine din formular și rămâne aceeași la reîncercare: baza de date nu face a doua factură.
 * Prețurile nu se primesc din browser; `total` e suma văzută, doar pentru comparație.
 */
export async function createInvoice(input: {
  key: string;
  clientId: string;
  items: { service_id: string; qty: number }[];
  dueDays: number;
  total: number;
}): Promise<{ result: CreateInvoiceResult; number?: string }> {
  const session = await requireAdmin();
  const { key, clientId, dueDays, total } = input ?? {};
  const items = parseInvoiceItems(input?.items);
  if (typeof key !== "string" || !UUID_PATTERN.test(key)) return { result: "error" };
  if (typeof clientId !== "string" || !UUID_PATTERN.test(clientId)) return { result: "client" };
  if (!items || !Number.isInteger(dueDays) || dueDays < 0 || dueDays > INVOICE_DUE_DAYS_MAX) return { result: "items" };
  if (!Number.isSafeInteger(total) || total < 0) return { result: "price" };

  const { data, error } = await session.supabase.rpc("create_invoice", {
    p_key: key,
    p_client_id: clientId,
    p_items: items,
    p_due_days: dueDays,
    p_expected_total: total,
  });
  const reply = data as { result?: string; number?: number } | null;
  const result = CREATE_RESULTS.find((value) => value === reply?.result);
  if (error || !result) {
    console.error("[facturi] Eroare la emitere:", describeError(error));
    return { result: "error" };
  }

  revalidatePath(`/admin/crm/${clientId}`);
  return result === "ok" && reply?.number ? { result, number: invoiceNumber(reply.number) } : { result };
}

/* ───────────── Achitarea ───────────── */

export async function markInvoicePaid(id: string): Promise<{ result: "ok" | "error" }> {
  const session = await requireAdmin();
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) return { result: "error" };

  const { data, error } = await session.supabase.rpc("mark_invoice_paid", { p_id: id });
  if (error || (data !== "ok" && data !== "already")) {
    console.error("[facturi] Eroare la marcarea achitării:", describeError(error));
    return { result: "error" };
  }
  revalidatePath("/admin/crm", "layout");
  return { result: "ok" };
}

/* ───────────── Trimiterea în Telegram ───────────── */

export type SendInvoiceResult = SendOutcome | "busy" | "confirm" | "no_telegram" | "already_paid" | "error";

export async function sendInvoice(id: string, again: boolean): Promise<{ result: SendInvoiceResult }> {
  const session = await requireAdmin();
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) return { result: "error" };

  try {
    // PDF-ul întâi: dacă nu iese, trimiterea nici nu începe.
    const prepared = await getInvoicePdf(session.supabase, id);
    if (!prepared) return { result: "error" };
    const { invoice, pdf } = prepared;

    // Destinatarul vine doar din clientul facturii.
    const { data: client, error: clientError } = await session.supabase
      .from("clients")
      .select("telegram_user_id")
      .eq("id", invoice.client_id)
      .maybeSingle<{ telegram_user_id: number | null }>();
    if (clientError) throw clientError;
    if (!client?.telegram_user_id) return { result: "no_telegram" };

    const { data: claim, error: claimError } = await session.supabase.rpc("claim_invoice_send", {
      p_id: id,
      p_again: again === true,
    });
    if (claimError) throw claimError;
    if (claim === "busy" || claim === "confirm") {
      revalidatePath(`/admin/crm/${invoice.client_id}`);
      return { result: claim };
    }
    if (claim === "paid") {
      revalidatePath(`/admin/crm/${invoice.client_id}`);
      return { result: "already_paid" };
    }
    if (claim !== "ok") return { result: "error" };

    const copy = getDictionary(defaultLocale).admin.invoices.telegram;
    const number = invoiceNumber(invoice.number);
    const caption = format(invoice.issuer.is_demo ? copy.captionDemo : copy.caption, {
      number,
      issuer: invoice.issuer.name,
      total: formatLei(invoice.total_bani),
      due: formatDay(invoice.due_on),
    });
    const outcome = await sendTelegramDocument(client.telegram_user_id, { bytes: pdf, name: `${number}.pdf` }, caption);

    // La „unknown” rezervarea rămâne: lista arată rezultatul nesigur, iar retrimiterea cere confirmare.
    if (outcome !== "unknown") {
      const { error } = await session.supabase.rpc("finish_invoice_send", { p_id: id, p_ok: outcome === "sent" });
      if (error) console.error("[facturi] Eroare la salvarea trimiterii:", describeError(error));
    }
    revalidatePath(`/admin/crm/${invoice.client_id}`);
    return { result: outcome };
  } catch (error) {
    console.error("[facturi] Eroare la trimitere:", describeError(error));
    return { result: "error" };
  }
}
