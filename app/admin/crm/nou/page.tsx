import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AddClientForm } from "@/components/admin/AddClientForm";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/admin-auth";
import { defaultLocale, getDictionary } from "@/lib/i18n";

export const metadata: Metadata = { title: getDictionary(defaultLocale).admin.crm.metaTitle };

export default async function NewClientPage() {
  const { meta, admin } = getDictionary(defaultLocale);
  const { crm } = admin;
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email} active="crm">
      <Link href="/admin/crm" className="admin-back">
        ← {crm.card.back}
      </Link>
      <div className="crm-new">
        <h1>{crm.form.title}</h1>
        <p className="admin-lead">{crm.form.lead}</p>
        <AddClientForm copy={crm.form} />
      </div>
    </AdminShell>
  );
}
