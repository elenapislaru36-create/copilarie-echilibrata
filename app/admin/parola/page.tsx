import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { getAdminSession } from "@/lib/admin-auth";
import { defaultLocale, getDictionary } from "@/lib/i18n";

export const metadata: Metadata = { title: getDictionary(defaultLocale).admin.password.metaTitle };

export default async function AdminPasswordPage() {
  const { meta, admin } = getDictionary(defaultLocale);
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email}>
      <div className="admin-login">
        <h1>{admin.password.title}</h1>
        <p className="admin-lead">{admin.password.lead}</p>
        <PasswordForm copy={admin.password} />
      </div>
    </AdminShell>
  );
}
