"use client";

import { useActionState, useId, useState } from "react";
import { saveNotes, type NotesState } from "@/app/admin/crm/actions";
import type { CrmCopy } from "@/content/types";
import { NOTES_MAX } from "@/lib/crm";

const initialState: NotesState = { result: null };

export function NotesForm({ id, notes, copy }: { id: string; notes: string; copy: CrmCopy["card"] }) {
  const fieldId = useId();
  const [state, formAction, pending] = useActionState(saveNotes, initialState);
  const [value, setValue] = useState(notes);
  const [saved, setSaved] = useState(notes);
  const [lastResult, setLastResult] = useState(state);

  // După o salvare reușită, textul salvat devine noul punct de comparație.
  if (state !== lastResult) {
    setLastResult(state);
    if (state.result === "saved") setSaved(value.trim());
  }

  return (
    <form action={formAction} className="notes-form">
      <input type="hidden" name="id" value={id} />
      <div className="field">
        <label htmlFor={fieldId}>{copy.notes}</label>
        <textarea
          id={fieldId}
          name="notes"
          value={value}
          maxLength={NOTES_MAX}
          onChange={(event) => setValue(event.target.value)}
          aria-describedby={`${fieldId}-hint`}
        />
        <span id={`${fieldId}-hint`} className="field__hint">
          {copy.notesHint}
        </span>
      </div>
      <div className="status-form__actions">
        <button type="submit" className="btn btn--primary btn--small" disabled={pending || value.trim() === saved}>
          {pending ? copy.savingNotes : copy.saveNotes}
        </button>
        {!pending && state.result === "saved" && value.trim() === saved && (
          <p className="status-form__msg" role="status">
            {copy.notesSaved}
          </p>
        )}
        {!pending && state.result === "error" && (
          <p className="form-alert" role="alert">
            {copy.notesError}
          </p>
        )}
      </div>
    </form>
  );
}
