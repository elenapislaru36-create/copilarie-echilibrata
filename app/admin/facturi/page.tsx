import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { InvoiceSettingsForm } from "@/components/admin/InvoiceSettingsForm";
import { ServicesForm } from "@/components/admin/ServicesForm";
import { getAdminSession } from "@/lib/admin-auth";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import type { InvoiceIssuer, ServiceRow } from "@/lib/invoices";
import { describeError } from "@/lib/log";

export const metadata: Metadata = { title: getDictionary(defaultLocale).admin.invoices.metaTitle };

export default async function InvoicesPage() {
  const { meta, admin } = getDictionary(defaultLocale);
  const copy = admin.invoices;
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  const [settings, services] = await Promise.all([
    session.supabase
      .from("invoice_settings")
      .select(
        "name:issuer_name, idno:issuer_idno, address:issuer_address, bank:issuer_bank, iban:issuer_iban, is_demo",
      )
      .maybeSingle<InvoiceIssuer>(),
    session.supabase
      .from("services")
      .select("id, name, price_bani, active")
      .order("active", { ascending: false })
      .order("name")
      .returns<ServiceRow[]>(),
  ]);
  const error = settings.error ?? services.error;
  if (error) console.error("[facturi] Eroare la citirea setărilor:", describeError(error));

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email} active="invoices">
      <div className="admin-title">
        <div>
          <h1>{copy.title}</h1>
          <p className="admin-lead">{copy.lead}</p>
        </div>
      </div>
      {!settings.data || !services.data ? (
        <p className="form-alert" role="alert">
          {copy.loadError}
        </p>
      ) : (
        <div className="invoice-settings">
          <ServicesForm services={services.data} copy={copy.services} />
          <InvoiceSettingsForm issuer={settings.data} copy={copy.issuer} />
        </div>
      )}
    </AdminShell>
  );
}
