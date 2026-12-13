import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { StatusForm } from "@/components/admin/StatusForm";
import { getAdminSession } from "@/lib/admin-auth";
import { formatDateTime } from "@/lib/datetime";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { isRequestStatus } from "@/lib/requests";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { meta, admin } = getDictionary(defaultLocale);
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  const { id } = await params;
  const { data } = UUID.test(id)
    ? await session.supabase
        .from("requests")
        .select("id, created_at, updated_at, name, phone, comment, status")
        .eq("id", id)
        .maybeSingle()
    : { data: null };

  const status = data && isRequestStatus(data.status) ? data.status : null;

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email} active="requests">
      <Link href="/admin" className="admin-back">
        ← {admin.detail.back}
      </Link>

      {!data || !status ? (
        <p className="admin-empty">{admin.detail.notFound}</p>
      ) : (
        <article className="admin-card admin-detail">
          <header className="admin-detail__head">
            <div>
              <p className="admin-detail__label">{admin.detail.title}</p>
              <h1>{data.name}</h1>
            </div>
            <StatusBadge status={status} label={admin.statusLabels[status]} />
          </header>

          <dl className="admin-detail__grid">
            <div>
              <dt>{admin.detail.receivedAt}</dt>
              <dd>{formatDateTime(data.created_at)}</dd>
            </div>
            <div>
              <dt>{admin.detail.phone}</dt>
              <dd>
                <a href={`tel:${data.phone.replace(/[^\d+]/g, "")}`}>{data.phone}</a>
              </dd>
            </div>
            <div>
              <dt>{admin.detail.updatedAt}</dt>
              <dd>{formatDateTime(data.updated_at)}</dd>
            </div>
            <div className="admin-detail__wide">
              <dt>{admin.detail.comment}</dt>
              <dd className="admin-detail__comment">{data.comment}</dd>
            </div>
          </dl>

          <StatusForm key={status} id={data.id} current={status} labels={admin.statusLabels} copy={admin.detail} />
        </article>
      )}
    </AdminShell>
  );
}
