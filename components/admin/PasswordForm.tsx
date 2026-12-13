"use client";

import { useActionState } from "react";
import { changePassword, type PasswordState } from "@/app/admin/actions";
import type { AdminCopy } from "@/content/types";

const initialState: PasswordState = { result: null };

/** Aceeași limită ca pe server (app/admin/actions.ts). */
const PASSWORD_MIN = 10;

export function PasswordForm({ copy }: { copy: AdminCopy["password"] }) {
  const [state, formAction, pending] = useActionState(changePassword, initialState);
  const error =
    state.result === "tooShort"
      ? copy.tooShort
      : state.result === "mismatch"
        ? copy.mismatch
        : state.result === "error"
          ? copy.error
          : null;

  return (
    <form action={formAction} className="admin-card request__form">
      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}
      {!pending && state.result === "saved" && (
        <p className="status-form__msg" role="status">
          {copy.saved}
        </p>
      )}
      <div className="field">
        <label htmlFor="admin-new-password">{copy.newPassword}</label>
        <input
          id="admin-new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          required
          aria-describedby="admin-new-password-hint"
        />
        <span id="admin-new-password-hint" className="field__hint">
          {copy.hint}
        </span>
      </div>
      <div className="field">
        <label htmlFor="admin-confirm-password">{copy.confirm}</label>
        <input
          id="admin-confirm-password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          required
        />
      </div>
      <button type="submit" className="btn btn--primary" disabled={pending}>
        {pending ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}
