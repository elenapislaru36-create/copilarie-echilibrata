import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { getAdminSession } from "@/lib/admin-auth";
import { formatDateTime } from "@/lib/datetime";
import { format } from "@/lib/format";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { REQUEST_STATUSES, isRequestStatus, type RequestStatus } from "@/lib/requests";

interface RequestRow {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  comment: string;
  status: RequestStatus;
}

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const { meta, admin } = getDictionary(defaultLocale);
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  const params = await searchParams;
  const filter = isRequestStatus(params.status) ? params.status : null;

  const { data, error } = await session.supabase
    .from("requests")
    .select("id, created_at, name, phone, comment, status")
    .order("created_at", { ascending: false })
    .limit(500);

  const all = (data ?? []) as RequestRow[];
  const rows = filter ? all.filter((row) => row.status === filter) : all;

  const chips: { key: RequestStatus | null; label: string; count: number }[] = [
    { key: null, label: admin.list.all, count: all.length },
    ...REQUEST_STATUSES.map((status) => ({
      key: status,
      label: admin.statusLabels[status],
      count: all.filter((row) => row.status === status).length,
    })),
  ];

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email} active="requests">
      <div className="admin-title">
        <div>
          <h1>{admin.list.title}</h1>
          <p className="admin-lead">{admin.list.lead}</p>
        </div>
        <p className="admin-count">{format(
            admin.list.count[new Intl.PluralRules(defaultLocale).select(rows.length) as "one" | "few" | "other"] ??
              admin.list.count.other,
            { count: rows.length },
          )}</p>
      </div>

      <nav className="filter" aria-label={admin.list.filterLabel}>
        {chips.map((chip) => (
          <Link
            key={chip.key ?? "all"}
            href={chip.key ? `/admin?status=${chip.key}` : "/admin"}
            className="chip"
            aria-current={filter === chip.key ? "page" : undefined}
          >
            {chip.label}
            <span className="chip__count">{chip.count}</span>
          </Link>
        ))}
      </nav>

      {error ? (
        <p className="form-alert" role="alert">
          {admin.list.loadError}
        </p>
      ) : rows.length === 0 ? (
        <p className="admin-empty">{filter ? admin.list.emptyFiltered : admin.list.empty}</p>
      ) : (
        <div className="admin-table" role="table" aria-label={admin.list.title}>
          <div className="admin-table__head" role="row">
            <span role="columnheader">{admin.list.columns.date}</span>
            <span role="columnheader">{admin.list.columns.name}</span>
            <span role="columnheader">{admin.list.columns.phone}</span>
            <span role="columnheader">{admin.list.columns.comment}</span>
            <span role="columnheader">{admin.list.columns.status}</span>
          </div>
          {rows.map((row) => (
            <Link key={row.id} href={`/admin/cereri/${row.id}`} className="admin-table__row" role="row">
              <span role="cell" className="admin-table__date">
                {formatDateTime(row.created_at)}
              </span>
              <span role="cell" className="admin-table__name">
                {row.name}
              </span>
              <span role="cell" className="admin-table__phone">
                {row.phone}
              </span>
              <span role="cell" className="admin-table__comment">
                {row.comment}
              </span>
              <span role="cell" className="admin-table__status">
                <StatusBadge status={row.status} label={admin.statusLabels[row.status]} />
              </span>
            </Link>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
