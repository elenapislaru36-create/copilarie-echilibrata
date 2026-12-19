"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "@/app/admin/actions";
import type { AdminCopy } from "@/content/types";

const initialState: LoginState = { error: null };

export function LoginForm({ copy }: { copy: AdminCopy["login"] }) {
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const message =
    state.error === "notAdmin"
      ? copy.notAdmin
      : state.error === "tooMany"
        ? copy.tooMany
        : state.error === "notConfigured"
          ? copy.unavailable
          : state.error
            ? copy.invalid
            : null;

  return (
    <form action={formAction} className="admin-card request__form">
      {message && (
        <p className="form-alert" role="alert">
          {message}
        </p>
      )}
      <div className="field">
        <label htmlFor="admin-email">{copy.email}</label>
        <input id="admin-email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="admin-password">{copy.password}</label>
        <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button type="submit" className="btn btn--primary" disabled={pending}>
        {pending ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}
