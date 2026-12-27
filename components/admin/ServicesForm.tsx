"use client";

import { useActionState, useId, useState } from "react";
import { addService, updateService, type ServiceState } from "@/app/admin/crm/facturi/actions";
import type { InvoicesCopy } from "@/content/types";
import { SERVICE_NAME_MAX, formatLei, type ServiceRow } from "@/lib/invoices";

type Copy = InvoicesCopy["services"];
const initialState: ServiceState = { result: null };
const priceText = (bani: number) => formatLei(bani).replace(/\u00a0lei$/, "");

export function ServicesForm({ services, copy }: { services: ServiceRow[]; copy: Copy }) {
  return (
    <section className="admin-card request__form">
      <h2>{copy.title}</h2>
      <p className="field__hint">{copy.lead}</p>
      {services.length === 0 ? (
        <p className="crm-muted">{copy.empty}</p>
      ) : (
        <ul className="invoice-services">
          {services.map((service) => (
            <li key={`${service.id}-${service.name}-${service.price_bani}`}>
              <ServiceItem service={service} copy={copy} />
            </li>
          ))}
        </ul>
      )}
      {/* Cheia nouă după fiecare adăugare golește câmpurile. */}
      <AddService key={services.length} copy={copy} />
    </section>
  );
}

function ServiceItem({ service, copy }: { service: ServiceRow; copy: Copy }) {
  const [state, formAction, pending] = useActionState(updateService, initialState);
  const [name, setName] = useState(service.name);
  const [price, setPrice] = useState(priceText(service.price_bani));
  const changed = name !== service.name || price !== priceText(service.price_bani);

  return (
    <form action={formAction} className="invoice-service" data-active={service.active}>
      <input type="hidden" name="id" value={service.id} />
      <ServiceFields copy={copy} name={name} price={price} onName={setName} onPrice={setPrice} />
      <div className="invoice-actions">
        <button type="submit" name="intent" value="save" className="btn btn--ghost btn--small" disabled={pending || !changed}>
          {pending ? copy.saving : copy.save}
        </button>
        <button
          type="submit"
          name="intent"
          value={service.active ? "off" : "on"}
          className="btn btn--ghost btn--small"
          disabled={pending || changed}
        >
          {service.active ? copy.deactivate : copy.activate}
        </button>
        {!service.active && <span className="crm-muted">{copy.inactive}</span>}
      </div>
      <ServiceError state={state} pending={pending} copy={copy} />
    </form>
  );
}

function AddService({ copy }: { copy: Copy }) {
  const [state, formAction, pending] = useActionState(addService, initialState);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");

  return (
    <form action={formAction} className="invoice-service">
      <h3>{copy.addTitle}</h3>
      <ServiceFields copy={copy} name={name} price={price} onName={setName} onPrice={setPrice} />
      <div className="invoice-actions">
        <button type="submit" className="btn btn--primary btn--small" disabled={pending}>
          {pending ? copy.saving : copy.add}
        </button>
      </div>
      <ServiceError state={state} pending={pending} copy={copy} />
    </form>
  );
}

function ServiceFields(props: {
  copy: Copy;
  name: string;
  price: string;
  onName: (value: string) => void;
  onPrice: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="invoice-service__fields">
      <div className="field">
        <label htmlFor={`${id}-name`}>{props.copy.name}</label>
        <input
          id={`${id}-name`}
          name="name"
          value={props.name}
          maxLength={SERVICE_NAME_MAX}
          onChange={(event) => props.onName(event.target.value)}
          autoComplete="off"
          required
        />
      </div>
      <div className="field">
        <label htmlFor={`${id}-price`}>{props.copy.price}</label>
        <input
          id={`${id}-price`}
          name="price"
          value={props.price}
          inputMode="decimal"
          onChange={(event) => props.onPrice(event.target.value)}
          autoComplete="off"
          required
        />
      </div>
    </div>
  );
}

function ServiceError({ state, pending, copy }: { state: ServiceState; pending: boolean; copy: Copy }) {
  if (pending || state.result === null || state.result === "saved") return null;
  return (
    <p className="form-alert" role="alert">
      {copy.errors[state.result]}
    </p>
  );
}
