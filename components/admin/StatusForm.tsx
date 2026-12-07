"use client";

import { useActionState, useState } from "react";
import { updateStatus, type StatusState } from "@/app/admin/actions";
import type { AdminCopy } from "@/content/types";
import { REQUEST_STATUSES, type RequestStatus } from "@/lib/requests";

const initialState: StatusState = { result: null };

export function StatusForm({
  id,
  current,
  labels,
  copy,
}: {
  id: string;
  current: RequestStatus;
  labels: AdminCopy["statusLabels"];
  copy: AdminCopy["detail"];
}) {
  const [state, formAction, pending] = useActionState(updateStatus, initialState);
  const [selected, setSelected] = useState<RequestStatus>(current);

  return (
    <form action={formAction} className="status-form">
      <input type="hidden" name="id" value={id} />
      <fieldset>
        <legend>{copy.status}</legend>
        <div className="status-form__options">
          {REQUEST_STATUSES.map((status) => (
            <label key={status} className="status-option" data-status={status}>
              <input
                type="radio"
                name="status"
                value={status}
                checked={selected === status}
                onChange={() => setSelected(status)}
              />
              <span>{labels[status]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="status-form__actions">
        <button type="submit" className="btn btn--primary" disabled={pending || selected === current}>
          {pending ? copy.saving : copy.save}
        </button>
        {!pending && state.result === "saved" && (
          <p className="status-form__msg" role="status">
            {copy.saved}
          </p>
        )}
        {!pending && state.result === "error" && (
          <p className="form-alert" role="alert">
            {copy.saveError}
          </p>
        )}
      </div>
    </form>
  );
}
