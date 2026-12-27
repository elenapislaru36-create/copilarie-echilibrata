import type { SupabaseClient } from "@supabase/supabase-js";
import { renderInvoicePdf } from "./invoice-pdf";
import { INVOICE_BUCKET, type InvoiceRow } from "./invoices";
import { describeError } from "./log";

/** Coloanele din InvoiceRow. request și request_key rămân în bază. */
export const INVOICE_COLUMNS =
  "id, number, client_id, client_name, issuer, items, total_bani, issued_on, due_on, status, sending_at, sent_at, uncertain_at";

/**
 * Factura și PDF-ul ei. Fișierul se ia din bucket-ul privat; dacă lipsește, se face din copia
 * salvată în bază și se păstrează. `supabase` e clientul legat de sesiunea administratorului (RLS).
 * null = factura nu există sau utilizatorul nu are dreptul s-o vadă. Aruncă dacă PDF-ul nu se poate face.
 */
export async function getInvoicePdf(
  supabase: SupabaseClient,
  id: string,
): Promise<{ invoice: InvoiceRow; pdf: Buffer } | null> {
  const { data: invoice, error } = await supabase
    .from("invoices")
    .select(INVOICE_COLUMNS)
    .eq("id", id)
    .maybeSingle<InvoiceRow>();
  if (error) throw error;
  if (!invoice) return null;

  const storage = supabase.storage.from(INVOICE_BUCKET);
  const path = `${invoice.id}.pdf`;
  const { data: saved } = await storage.download(path);
  if (saved) return { invoice, pdf: Buffer.from(await saved.arrayBuffer()) };

  const pdf = await renderInvoicePdf(invoice);
  const { error: uploadError } = await storage.upload(path, pdf, { contentType: "application/pdf", upsert: false });
  // Factura se arată și dacă nu s-a putut salva; „există deja” = a fost salvată între timp de altă cerere.
  if (uploadError && !/exists/i.test(uploadError.message)) {
    console.error("[facturi] Eroare la salvarea PDF-ului:", describeError(uploadError));
  }
  return { invoice, pdf };
}
