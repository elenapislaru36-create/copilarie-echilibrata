import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminSession } from "@/lib/admin-auth";
import { defaultLocale, getDictionary } from "@/lib/i18n";

export default async function AdminLoginPage() {
  const { meta, admin } = getDictionary(defaultLocale);
  const session = await getAdminSession();
  if (session.status === "admin") redirect("/admin/crm");

  return (
    <AdminShell siteName={meta.siteName} copy={admin}>
      <div className="admin-login">
        <h1>{admin.login.title}</h1>
        <p className="admin-lead">{admin.login.lead}</p>
        {session.status === "not_configured" ? (
          <p className="form-alert" role="alert">
            {admin.notConfigured}
          </p>
        ) : (
          <LoginForm copy={admin.login} />
        )}
      </div>
    </AdminShell>
  );
}
