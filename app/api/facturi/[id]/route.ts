import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { UUID_PATTERN } from "@/lib/crm";
import { getInvoicePdf } from "@/lib/invoice-store";
import { invoiceNumber } from "@/lib/invoices";
import { describeError } from "@/lib/log";

/** PDF-ul unei facturi, doar pentru administratorul logat. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const refuse = (error: string, status: number) =>
    NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

  const session = await getAdminSession();
  if (session.status !== "admin") {
    return session.status === "not_admin" ? refuse("forbidden", 403) : refuse("unauthorized", 401);
  }

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return refuse("not_found", 404);

  try {
    const result = await getInvoicePdf(session.supabase, id);
    if (!result) return refuse("not_found", 404);
    return new NextResponse(new Uint8Array(result.pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${invoiceNumber(result.invoice.number)}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[facturi] Eroare la PDF:", describeError(error));
    return refuse("pdf", 500);
  }
}
