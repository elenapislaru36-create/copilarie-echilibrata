import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { StageMoveForm } from "@/components/admin/StageMoveForm";
import { getAdminSession } from "@/lib/admin-auth";
import { CLIENT_STAGES, type ClientRow } from "@/lib/crm";
import { formatDateTime } from "@/lib/datetime";
import { format } from "@/lib/format";
import { defaultLocale, getDictionary } from "@/lib/i18n";

export const metadata: Metadata = { title: getDictionary(defaultLocale).admin.crm.metaTitle };

export default async function CrmBoardPage() {
  const { meta, admin } = getDictionary(defaultLocale);
  const { crm } = admin;
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  const { data, error } = await session.supabase
    .from("clients")
    .select("id, created_at, name, phone, source, stage")
    .order("created_at", { ascending: false })
    .limit(1000);

  const clients = (data ?? []) as Pick<ClientRow, "id" | "created_at" | "name" | "phone" | "source" | "stage">[];
  const plural = new Intl.PluralRules(defaultLocale).select(clients.length) as "one" | "few" | "other";

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email} active="crm">
      <div className="admin-title">
        <div>
          <h1>{crm.board.title}</h1>
          <p className="admin-lead">{crm.board.lead}</p>
        </div>
        <div className="crm-title__side">
          <p className="admin-count">{format(crm.board.total[plural] ?? crm.board.total.other, { count: clients.length })}</p>
          <Link href="/admin/crm/nou" className="btn btn--primary btn--small">
            {crm.board.add}
          </Link>
          <Link href="/admin/crm/document" className="btn btn--ghost btn--small">
            {crm.board.upload}
          </Link>
        </div>
      </div>

      {error ? (
        <p className="form-alert" role="alert">
          {crm.board.loadError}
        </p>
      ) : (
        <div className="crm-board">
          {CLIENT_STAGES.map((stage) => {
            const column = clients.filter((client) => client.stage === stage);
            return (
              <section key={stage} className="crm-column" data-stage={stage} aria-labelledby={`etapa-${stage}`}>
                <h2 id={`etapa-${stage}`} className="crm-column__title">
                  {crm.stageLabels[stage]}
                  <span className="chip__count">{column.length}</span>
                </h2>
                {column.length === 0 ? (
                  <p className="crm-column__empty">{crm.board.columnEmpty}</p>
                ) : (
                  <ul className="crm-column__list">
                    {column.map((client) => (
                      <li key={client.id} className="crm-card">
                        <Link href={`/admin/crm/${client.id}`} className="crm-card__name">
                          {client.name}
                        </Link>
                        {client.phone && <span className="crm-card__phone">{client.phone}</span>}
                        <span className="crm-card__meta">
                          <span className="source-badge" data-source={client.source}>
                            {crm.sourceLabels[client.source]}
                          </span>
                          <time dateTime={client.created_at}>{formatDateTime(client.created_at)}</time>
                        </span>
                        <StageMoveForm
                          key={client.stage}
                          id={client.id}
                          current={client.stage}
                          labels={crm.stageLabels}
                          copy={crm.move}
                          compact
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
