import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { DocumentUpload } from "@/components/admin/DocumentUpload";
import { getAdminSession } from "@/lib/admin-auth";
import { isRecognitionConfigured } from "@/lib/document-recognition";
import { defaultLocale, getDictionary } from "@/lib/i18n";

export const metadata: Metadata = { title: getDictionary(defaultLocale).admin.crm.metaTitle };

export default async function DocumentUploadPage() {
  const { meta, admin } = getDictionary(defaultLocale);
  const { crm } = admin;
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email} active="crm">
      <Link href="/admin/crm" className="admin-back">
        ← {crm.card.back}
      </Link>
      <div className="doc-page">
        <h1>{crm.document.title}</h1>
        <p className="admin-lead">{crm.document.lead}</p>
        <DocumentUpload
          copy={crm.document}
          fieldErrors={crm.form.errors}
          recognitionConfigured={isRecognitionConfigured()}
        />
      </div>
    </AdminShell>
  );
}
