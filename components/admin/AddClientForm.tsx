"use client";

import { useActionState } from "react";
import { addClient, type AddClientState } from "@/app/admin/crm/actions";
import type { CrmCopy } from "@/content/types";
import { NOTES_MAX } from "@/lib/crm";

const initialState: AddClientState = { errors: {}, saveError: false, values: { name: "", phone: "", notes: "" } };

export function AddClientForm({ copy }: { copy: CrmCopy["form"] }) {
  const [state, formAction, pending] = useActionState(addClient, initialState);
  const { errors, values } = state;
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form action={formAction} className="admin-card request__form crm-form" noValidate>
      {(hasErrors || state.saveError) && (
        <p className="form-alert" role="alert">
          {state.saveError ? copy.saveError : copy.errorSummary}
        </p>
      )}

      <div className="field" data-invalid={errors.name ? "true" : undefined}>
        <label htmlFor="client-name">{copy.name}</label>
        <input
          id="client-name"
          name="name"
          defaultValue={values.name}
          key={`name-${values.name}`}
          autoComplete="off"
          required
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "client-name-error" : undefined}
        />
        {errors.name && (
          <span id="client-name-error" className="field__error">
            {copy.errors.name[errors.name]}
          </span>
        )}
      </div>

      <div className="field" data-invalid={errors.phone ? "true" : undefined}>
        <label htmlFor="client-phone">{copy.phone}</label>
        <input
          id="client-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          defaultValue={values.phone}
          key={`phone-${values.phone}`}
          autoComplete="off"
          required
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={errors.phone ? "client-phone-error" : "client-phone-hint"}
        />
        {errors.phone ? (
          <span id="client-phone-error" className="field__error">
            {copy.errors.phone[errors.phone]}
          </span>
        ) : (
          <span id="client-phone-hint" className="field__hint">
            {copy.phoneHint}
          </span>
        )}
      </div>

      <div className="field">
        <label htmlFor="client-notes">{copy.notes}</label>
        <textarea
          id="client-notes"
          name="notes"
          defaultValue={values.notes}
          key={`notes-${values.notes.length}`}
          maxLength={NOTES_MAX}
          aria-describedby="client-notes-hint"
        />
        <span id="client-notes-hint" className="field__hint">
          {copy.notesHint}
        </span>
      </div>

      <p className="field__hint">{copy.aiNote}</p>

      <button type="submit" className="btn btn--primary" disabled={pending}>
        {pending ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}
