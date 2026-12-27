"use client";

import { useState, useTransition } from "react";
import { markInvoicePaid, sendInvoice, type SendInvoiceResult } from "@/app/admin/crm/facturi/actions";
import type { InvoicesCopy } from "@/content/types";
import { formatDateTime } from "@/lib/datetime";
import { format } from "@/lib/format";
import { formatDay, formatLei, invoiceNumber, type InvoiceRow } from "@/lib/invoices";

export type InvoiceListItem = Pick<
  InvoiceRow,
  "id" | "number" | "total_bani" | "issued_on" | "due_on" | "status" | "sending_at" | "sent_at" | "uncertain_at"
>;

export function InvoiceList({
  invoices,
  hasTelegram,
  copy,
}: {
  invoices: InvoiceListItem[];
  hasTelegram: boolean;
  copy: InvoicesCopy["list"];
}) {
  if (invoices.length === 0) return <p className="crm-muted">{copy.empty}</p>;
  return (
    <>
      <ul className="invoice-list">
        {invoices.map((invoice) => (
          <InvoiceItem key={invoice.id} invoice={invoice} hasTelegram={hasTelegram} copy={copy} />
        ))}
      </ul>
      {!hasTelegram && <p className="field__hint">{copy.noTelegram}</p>}
    </>
  );
}

function InvoiceItem({
  invoice,
  hasTelegram,
  copy,
}: {
  invoice: InvoiceListItem;
  hasTelegram: boolean;
  copy: InvoicesCopy["list"];
}) {
  const [pending, startTransition] = useTransition();
  const [asking, setAsking] = useState<"paid" | "again" | null>(null);
  const [error, setError] = useState<Exclude<SendInvoiceResult, "sent"> | "paid" | null>(null);
  const uncertain = invoice.sending_at ?? invoice.uncertain_at;
  const touched = Boolean(invoice.sending_at || invoice.sent_at || invoice.uncertain_at);

  const run = (action: () => Promise<typeof error>) => {
    setAsking(null);
    setError(null);
    startTransition(async () => {
      try {
        setError(await action());
      } catch {
        setError("error");
      }
    });
  };
  const pay = () => run(async () => ((await markInvoicePaid(invoice.id)).result === "ok" ? null : "paid"));
  const send = (again: boolean) =>
    run(async () => {
      const { result } = await sendInvoice(invoice.id, again);
      return result === "sent" ? null : result;
    });

  return (
    <li className="invoice-item">
      <div className="invoice-item__head">
        <strong>{invoiceNumber(invoice.number)}</strong>
        <span>{formatLei(invoice.total_bani)}</span>
        <span className="invoice-status" data-status={invoice.status}>
          {copy.status[invoice.status]}
        </span>
      </div>
      <p className="field__hint">
        {format(copy.dates, { issued: formatDay(invoice.issued_on), due: formatDay(invoice.due_on) })}
      </p>
      {invoice.sent_at && <p className="field__hint">{format(copy.sentAt, { date: formatDateTime(invoice.sent_at) })}</p>}
      {uncertain && !pending && (
        <p className="field__hint">{format(copy.uncertain, { date: formatDateTime(uncertain) })}</p>
      )}

      {asking ? (
        <div className="invoice-actions" role="group" aria-label={copy.confirm[asking].question}>
          <span>{copy.confirm[asking].question}</span>
          <button
            type="button"
            className="btn btn--primary btn--small"
            onClick={() => (asking === "paid" ? pay() : send(true))}
          >
            {copy.confirm[asking].yes}
          </button>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => setAsking(null)}>
            {copy.confirm.no}
          </button>
        </div>
      ) : (
        <div className="invoice-actions">
          <a className="btn btn--ghost btn--small" href={`/api/facturi/${invoice.id}`} target="_blank" rel="noopener">
            {copy.open}
          </a>
          {hasTelegram && invoice.status === "unpaid" && (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              disabled={pending}
              onClick={() => (touched ? setAsking("again") : send(false))}
            >
              {touched ? copy.sendAgain : copy.send}
            </button>
          )}
          {invoice.status === "unpaid" && (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              disabled={pending}
              onClick={() => setAsking("paid")}
            >
              {copy.markPaid}
            </button>
          )}
          {pending && <span role="status">{copy.working}</span>}
        </div>
      )}
      {error && !pending && (
        <p className="form-alert" role="alert">
          {copy.errors[error]}
        </p>
      )}
    </li>
  );
}
