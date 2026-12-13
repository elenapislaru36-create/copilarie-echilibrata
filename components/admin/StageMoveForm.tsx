"use client";

import { useActionState, useId, useState } from "react";
import { changeStage, type StageState } from "@/app/admin/crm/actions";
import type { CrmCopy } from "@/content/types";
import { CLIENT_STAGES, type ClientStage } from "@/lib/crm";

const initialState: StageState = { result: null };

/** Lista de etape + butonul „Mută”: pe tablă (compact) și în fișa clientului. */
export function StageMoveForm({
  id,
  current,
  labels,
  copy,
  savedText,
  compact = false,
}: {
  id: string;
  current: ClientStage;
  labels: CrmCopy["stageLabels"];
  copy: CrmCopy["move"];
  savedText?: string;
  compact?: boolean;
}) {
  const selectId = useId();
  const [state, formAction, pending] = useActionState(changeStage, initialState);
  const [selected, setSelected] = useState<ClientStage>(current);

  return (
    <form action={formAction} className={compact ? "stage-move stage-move--compact" : "stage-move"}>
      <input type="hidden" name="id" value={id} />
      <label htmlFor={selectId} className={compact ? "visually-hidden" : "stage-move__label"}>
        {copy.label}
      </label>
      <div className="stage-move__row">
        <select
          id={selectId}
          name="stage"
          value={selected}
          onChange={(event) => setSelected(event.target.value as ClientStage)}
          data-stage={selected}
        >
          {CLIENT_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {labels[stage]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="btn btn--ghost btn--small"
          disabled={pending || selected === current}
        >
          {pending ? copy.submitting : copy.submit}
        </button>
      </div>
      {!pending && state.result === "error" && (
        <p className="form-alert" role="alert">
          {copy.error}
        </p>
      )}
      {!pending && state.result === "saved" && savedText && (
        <p className="status-form__msg" role="status">
          {savedText}
        </p>
      )}
    </form>
  );
}
