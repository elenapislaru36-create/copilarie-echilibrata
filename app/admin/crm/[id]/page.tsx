import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { InvoiceForm } from "@/components/admin/InvoiceForm";
import { InvoiceList, type InvoiceListItem } from "@/components/admin/InvoiceList";
import { NotesForm } from "@/components/admin/NotesForm";
import { StageMoveForm } from "@/components/admin/StageMoveForm";
import { getAdminSession } from "@/lib/admin-auth";
import { UUID_PATTERN, isClientStage, type ClientRow, type StageEventRow } from "@/lib/crm";
import { formatDateTime } from "@/lib/datetime";
import { DOCUMENT_BUCKET } from "@/lib/documents";
import { format } from "@/lib/format";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import type { ServiceRow } from "@/lib/invoices";
import { describeError } from "@/lib/log";

export const metadata: Metadata = { title: getDictionary(defaultLocale).admin.crm.metaTitle };

/** Cât timp e valabil linkul spre documentul original (bucket-ul rămâne privat). */
const DOCUMENT_LINK_SECONDS = 5 * 60;

export default async function CrmClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { meta, admin } = getDictionary(defaultLocale);
  const { crm, invoices: invoiceCopy } = admin;
  const session = await getAdminSession();
  if (session.status !== "admin") redirect("/admin/login");

  const { id } = await params;
  const valid = UUID_PATTERN.test(id);

  const [{ data: client }, { data: events }] = valid
    ? await Promise.all([
        session.supabase
          .from("clients")
          .select("id, created_at, updated_at, name, phone, source, stage, message, notes, request_id, telegram_username, telegram_user_id")
          .eq("id", id)
          .maybeSingle<ClientRow & { telegram_user_id: number | null }>(),
        session.supabase
          .from("client_stage_events")
          .select("id, from_stage, to_stage, changed_at, via")
          .eq("client_id", id)
          .order("changed_at", { ascending: true })
          .order("id", { ascending: true })
          .returns<StageEventRow[]>(),
      ])
    : [{ data: null }, { data: null }];

  // Chestionarul de hârtie (dacă clientul vine dintr-un document): link semnat, valabil câteva minute.
  let documentLink: { url: string | null; name: string } | null = null;
  if (client) {
    const { data: documentRow } = await session.supabase
      .from("client_documents")
      .select("storage_path, original_name")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ storage_path: string; original_name: string }>();

    if (documentRow) {
      const { data: signed, error: signError } = await session.supabase.storage
        .from(DOCUMENT_BUCKET)
        .createSignedUrl(documentRow.storage_path, DOCUMENT_LINK_SECONDS);
      if (signError) console.error("[documente] Eroare la linkul semnat:", describeError(signError));
      documentLink = { url: signed?.signedUrl ?? null, name: documentRow.original_name };
    }
  }

  // Facturile clientului, serviciile active și dacă datele emitentului sunt completate.
  const [invoices, services, issuer] = client
    ? await Promise.all([
        session.supabase
          .from("invoices")
          .select("id, number, total_bani, issued_on, due_on, status, sending_at, sent_at, uncertain_at")
          .eq("client_id", client.id)
          .order("number", { ascending: false })
          .returns<InvoiceListItem[]>(),
        session.supabase
          .from("services")
          .select("id, name, price_bani, active")
          .eq("active", true)
          .order("name")
          .returns<ServiceRow[]>(),
        session.supabase.from("invoice_settings").select("issuer_name").maybeSingle<{ issuer_name: string }>(),
      ])
    : [null, null, null];
  const invoiceError = invoices?.error ?? services?.error ?? issuer?.error;
  if (invoiceError) console.error("[facturi] Eroare la citirea facturilor:", describeError(invoiceError));

  return (
    <AdminShell siteName={meta.siteName} copy={admin} userEmail={session.user.email} active="crm">
      <Link href="/admin/crm" className="admin-back">
        ← {crm.card.back}
      </Link>

      {!client || !isClientStage(client.stage) ? (
        <p className="admin-empty">{crm.card.notFound}</p>
      ) : (
        <article className="admin-card admin-detail">
          <header className="admin-detail__head">
            <div>
              <p className="admin-detail__label">{crm.card.title}</p>
              <h1>{client.name}</h1>
            </div>
            <span className="stage-badge" data-stage={client.stage}>
              {crm.stageLabels[client.stage]}
            </span>
          </header>

          <dl className="admin-detail__grid">
            <div>
              <dt>{crm.card.phone}</dt>
              <dd>
                {client.phone ? (
                  <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`}>{client.phone}</a>
                ) : (
                  <span className="crm-muted">{crm.card.noPhone}</span>
                )}
              </dd>
            </div>
            <div>
              <dt>{crm.card.source}</dt>
              <dd>
                <span className="source-badge" data-source={client.source}>
                  {crm.sourceLabels[client.source]}
                </span>
              </dd>
            </div>
            <div>
              <dt>{crm.card.createdAt}</dt>
              <dd>{formatDateTime(client.created_at)}</dd>
            </div>
            <div>
              <dt>{crm.card.updatedAt}</dt>
              <dd>{formatDateTime(client.updated_at)}</dd>
            </div>
            {client.telegram_username && (
              <div>
                <dt>{crm.card.telegram}</dt>
                <dd>@{client.telegram_username}</dd>
              </div>
            )}
            {client.message && (
              <div className="admin-detail__wide">
                <dt>{crm.card.message}</dt>
                <dd className="admin-detail__comment">{client.message}</dd>
              </div>
            )}
            {client.request_id && (
              <div className="admin-detail__wide">
                <dd>
                  <Link href={`/admin/cereri/${client.request_id}`}>{crm.card.request} →</Link>
                </dd>
              </div>
            )}
            {documentLink && (
              <div className="admin-detail__wide">
                <dt>{crm.card.document}</dt>
                <dd>
                  {documentLink.url ? (
                    <a href={documentLink.url} target="_blank" rel="noopener noreferrer">
                      {crm.card.documentOpen} →
                    </a>
                  ) : (
                    <span className="crm-muted">{crm.card.documentError}</span>
                  )}
                </dd>
              </div>
            )}
          </dl>

          <div className="crm-section">
            <StageMoveForm
              key={client.stage}
              id={client.id}
              current={client.stage}
              labels={crm.stageLabels}
              copy={crm.move}
              savedText={crm.card.stageSaved}
            />
          </div>

          <div className="crm-section">
            <h2 className="admin-detail__label">{invoiceCopy.form.title}</h2>
            {invoices?.data && services?.data && issuer?.data ? (
              <>
                <InvoiceList
                  invoices={invoices.data}
                  hasTelegram={client.telegram_user_id !== null}
                  copy={invoiceCopy.list}
                />
                <InvoiceForm
                  clientId={client.id}
                  services={services.data}
                  ready={issuer.data.issuer_name !== ""}
                  copy={invoiceCopy.form}
                />
              </>
            ) : (
              <p className="form-alert" role="alert">
                {invoiceCopy.list.loadError}
              </p>
            )}
          </div>

          <div className="crm-section">
            <h2 className="admin-detail__label">{crm.card.history}</h2>
            {events && events.length > 0 ? (
              <ol className="crm-history">
                {events.map((event) => (
                  <li key={event.id} className="crm-history__item">
                    <time dateTime={event.changed_at}>{formatDateTime(event.changed_at)}</time>
                    <span>
                      {event.from_stage ? (
                        <>
                          <span className="stage-badge" data-stage={event.from_stage}>
                            {crm.stageLabels[event.from_stage]}
                          </span>
                          <span aria-hidden="true"> → </span>
                          <span className="stage-badge" data-stage={event.to_stage}>
                            {crm.stageLabels[event.to_stage]}
                          </span>
                        </>
                      ) : (
                        format(crm.card.historyCreated, { stage: crm.stageLabels[event.to_stage] })
                      )}
                    </span>
                    {event.via === "mcp" && (
                      <span className="source-badge" data-source="mcp" title={crm.card.historyMcpHint}>
                        {crm.card.historyMcp}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="crm-muted">{crm.card.historyEmpty}</p>
            )}
          </div>

          <div className="crm-section">
            <NotesForm id={client.id} notes={client.notes} copy={crm.card} />
          </div>
        </article>
      )}
    </AdminShell>
  );
}
