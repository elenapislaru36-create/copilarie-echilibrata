"use client";

import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { createInvoice, type CreateInvoiceResult } from "@/app/admin/crm/facturi/actions";
import type { InvoicesCopy } from "@/content/types";
import { format } from "@/lib/format";
import {
  INVOICE_DUE_DAYS_DEFAULT,
  INVOICE_DUE_DAYS_MAX,
  INVOICE_ITEMS_MAX,
  INVOICE_QTY_MAX,
  formatLei,
  type ServiceRow,
} from "@/lib/invoices";

type Line = { service_id: string; qty: string };

/** Emiterea unei facturi. Totalul de aici e doar pentru ochi: suma reală o calculează baza de date. */
export function InvoiceForm({
  clientId,
  services,
  ready,
  copy,
}: {
  clientId: string;
  services: ServiceRow[];
  /** Datele emitentului sunt completate */
  ready: boolean;
  copy: InvoicesCopy["form"];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ service_id: "", qty: "1" }]);
  const [days, setDays] = useState(String(INVOICE_DUE_DAYS_DEFAULT));
  const [message, setMessage] = useState<{ result: CreateInvoiceResult; number?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // Aceeași cheie la reîncercare (fără dubluri), una nouă după ce factura s-a făcut.
  const requestKey = useRef<string | null>(null);

  if (!ready || services.length === 0) {
    return (
      <p className="crm-muted">
        {copy.notReady} <Link href="/admin/facturi">{copy.openSettings} →</Link>
      </p>
    );
  }

  const change = (index: number, patch: Partial<Line>) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  const total = lines.reduce((sum, line) => {
    const price = services.find((service) => service.id === line.service_id)?.price_bani ?? 0;
    return sum + price * (Number(line.qty) || 0);
  }, 0);

  const submit = () => {
    if (pending) return;
    requestKey.current ??= crypto.randomUUID();
    const key = requestKey.current;
    setMessage(null);
    startTransition(async () => {
      let reply: Awaited<ReturnType<typeof createInvoice>>;
      try {
        reply = await createInvoice({
          key,
          clientId,
          items: lines.map((line) => ({ service_id: line.service_id, qty: Number(line.qty) })),
          dueDays: Number(days),
          total,
        });
      } catch {
        reply = { result: "error" };
      }
      if (reply.result === "ok" || reply.result === "conflict") requestKey.current = null;
      if (reply.result === "ok") {
        setLines([{ service_id: "", qty: "1" }]);
        setOpen(false);
      }
      setMessage(reply);
    });
  };

  return (
    <div className="invoice-form">
      {message?.result === "ok" && (
        <p className="status-form__msg" role="status">
          {format(copy.created, { number: message.number ?? "" })}
        </p>
      )}
      {!open ? (
        <button
          type="button"
          className="btn btn--primary btn--small"
          onClick={() => {
            setMessage(null);
            setOpen(true);
          }}
        >
          {copy.open}
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <fieldset disabled={pending}>
            {lines.map((line, index) => (
              <div className="invoice-line" key={index}>
                <div className="field">
                  <label htmlFor={`${id}-s${index}`}>{copy.service}</label>
                  <select
                    id={`${id}-s${index}`}
                    value={line.service_id}
                    onChange={(event) => change(index, { service_id: event.target.value })}
                    required
                  >
                    <option value="">{copy.choose}</option>
                    {services.map((service) => (
                      <option
                        key={service.id}
                        value={service.id}
                        disabled={lines.some((other, i) => i !== index && other.service_id === service.id)}
                      >
                        {service.name} · {formatLei(service.price_bani)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`${id}-q${index}`}>{copy.qty}</label>
                  <input
                    id={`${id}-q${index}`}
                    type="number"
                    min={1}
                    max={INVOICE_QTY_MAX}
                    step={1}
                    value={line.qty}
                    onChange={(event) => change(index, { qty: event.target.value })}
                    required
                  />
                </div>
                {lines.length > 1 && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--small"
                    aria-label={`${copy.remove} ${index + 1}`}
                    onClick={() => setLines(lines.filter((_, i) => i !== index))}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {lines.length < Math.min(INVOICE_ITEMS_MAX, services.length) && (
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => setLines([...lines, { service_id: "", qty: "1" }])}
              >
                {copy.addLine}
              </button>
            )}
            <div className="field invoice-days">
              <label htmlFor={`${id}-days`}>{copy.days}</label>
              <input
                id={`${id}-days`}
                type="number"
                min={0}
                max={INVOICE_DUE_DAYS_MAX}
                step={1}
                value={days}
                onChange={(event) => setDays(event.target.value)}
                required
              />
            </div>
            <p className="invoice-total">
              {copy.total}: <strong>{formatLei(total)}</strong>
            </p>
            <div className="invoice-actions">
              <button type="submit" className="btn btn--primary btn--small">
                {pending ? copy.submitting : copy.submit}
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => setOpen(false)}>
                {copy.cancel}
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {message && message.result !== "ok" && (
        <p className="form-alert" role="alert">
          {copy.errors[message.result]}
        </p>
      )}
    </div>
  );
}
