"use client";

import { startTransition, useActionState, useState } from "react";
import { saveIssuer, type IssuerState } from "@/app/admin/crm/facturi/actions";
import type { InvoicesCopy } from "@/content/types";
import { ISSUER_FIELDS, ISSUER_LIMITS, type InvoiceIssuer } from "@/lib/invoices";

const initialState: IssuerState = { result: null };

export function InvoiceSettingsForm({ issuer, copy }: { issuer: InvoiceIssuer; copy: InvoicesCopy["issuer"] }) {
  const [state, formAction, pending] = useActionState(saveIssuer, initialState);
  const [values, setValues] = useState(issuer);

  return (
    <form
      className="admin-card request__form"
      // Nu prin action={…}: după salvare React ar readuce bifa la starea ei de la deschiderea paginii.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      <h2>{copy.title}</h2>
      <p className="field__hint">{copy.lead}</p>
      {ISSUER_FIELDS.map((field) => (
        <div className="field" key={field}>
          <label htmlFor={`issuer-${field}`}>{copy.fields[field]}</label>
          <input
            id={`issuer-${field}`}
            name={field}
            value={values[field]}
            maxLength={ISSUER_LIMITS[field]}
            onChange={(event) => setValues({ ...values, [field]: event.target.value })}
            autoComplete="off"
            required
          />
        </div>
      ))}
      <label className="invoice-check">
        <input
          type="checkbox"
          name="is_demo"
          checked={values.is_demo}
          onChange={(event) => setValues({ ...values, is_demo: event.target.checked })}
        />
        <span>{copy.demo}</span>
      </label>
      <button type="submit" className="btn btn--primary btn--small" disabled={pending}>
        {pending ? copy.saving : copy.save}
      </button>
      {!pending && state.result === "saved" && (
        <p className="status-form__msg" role="status">
          {copy.saved}
        </p>
      )}
      {!pending && (state.result === "error" || state.result === "incomplete") && (
        <p className="form-alert" role="alert">
          {copy.errors[state.result]}
        </p>
      )}
    </form>
  );
}
