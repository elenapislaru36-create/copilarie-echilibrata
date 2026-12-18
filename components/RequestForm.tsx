"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import type { UiCopy } from "@/content/types";
import {
  REQUEST_FIELDS,
  REQUEST_LIMITS,
  normalizeRequest,
  validateField,
  validateRequest,
  type RequestErrors,
  type RequestField,
  type RequestInput,
  type SubmitResponse,
} from "@/lib/requests";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";

type Status = "idle" | "submitting" | "success";
type ServerError = keyof UiCopy["request"]["serverErrors"] | null;

const EMPTY: RequestInput = { name: "", phone: "", comment: "" };

export function RequestForm({ copy }: { copy: UiCopy["request"] }) {
  const formId = useId();
  const [values, setValues] = useState<RequestInput>(EMPTY);
  const [errors, setErrors] = useState<RequestErrors>({});
  const [touched, setTouched] = useState<Partial<Record<RequestField, boolean>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState<ServerError>(null);
  const [showSummary, setShowSummary] = useState(false);
  const fieldRefs = useRef<Partial<Record<RequestField, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const successRef = useRef<HTMLDivElement>(null);

  const fieldId = (field: RequestField) => `${formId}-${field}`;

  function checkField(field: RequestField, nextValues = values) {
    const value = normalizeRequest(nextValues)[field];
    const error = validateField(field, value);
    setErrors((current) => {
      const next = { ...current };
      if (error) next[field] = error;
      else delete next[field];
      return next;
    });
  }

  function handleChange(field: RequestField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field]) checkField(field, next);
  }

  function handleBlur(field: RequestField) {
    setTouched((current) => ({ ...current, [field]: true }));
    checkField(field);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    setServerError(null);

    const input = normalizeRequest(values);
    const found = validateRequest(input);
    setErrors(found);
    setTouched({ name: true, phone: true, comment: true });

    const firstInvalid = REQUEST_FIELDS.find((field) => found[field]);
    if (firstInvalid) {
      setShowSummary(true);
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }
    setShowSummary(false);

    const honeypot = new FormData(event.currentTarget).get("website");
    setStatus("submitting");
    try {
      const response = await fetch("/api/cereri", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, website: typeof honeypot === "string" ? honeypot : "" }),
      });
      const result = (await response.json().catch(() => null)) as SubmitResponse | null;

      if (result?.ok) {
        setStatus("success");
        setValues(EMPTY);
        setTouched({});
        requestAnimationFrame(() => successRef.current?.focus());
        return;
      }

      setStatus("idle");
      if (result && !result.ok && result.error === "validation") {
        setErrors(result.errors);
        setShowSummary(true);
      } else if (result && !result.ok && result.error === "not_configured") {
        setServerError("notConfigured");
      } else if (result && !result.ok && result.error === "rate_limited") {
        setServerError("rateLimited");
      } else if (result && !result.ok && result.error === "rate_limited_global") {
        setServerError("rateLimitedGlobal");
      } else {
        setServerError("server");
      }
    } catch {
      setStatus("idle");
      setServerError("network");
    }
  }

  function startAgain() {
    setStatus("idle");
    setErrors({});
    setServerError(null);
    requestAnimationFrame(() => fieldRefs.current.name?.focus());
  }

  return (
    <section id="cerere" className="section section--sage" aria-labelledby="cerere-title">
      <div className="container request">
        <div className="request__intro">
          <SectionHeading id="cerere-title" copy={copy} />
          <div className="request__aside">
            <h3>{copy.asideTitle}</h3>
            <ol>
              {copy.asidePoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ol>
          </div>
        </div>

        <div className="request__card">
          {status === "success" ? (
            <div ref={successRef} className="request__success" tabIndex={-1} role="status">
              <span className="request__success-icon">
                <Icon name="check" size={28} />
              </span>
              <h3>{copy.success.title}</h3>
              <p>{copy.success.text}</p>
              <button type="button" className="btn btn--ghost" onClick={startAgain}>
                {copy.success.again}
              </button>
            </div>
          ) : (
            <form className="request__form" noValidate onSubmit={handleSubmit}>
              {showSummary && Object.keys(errors).length > 0 && (
                <p className="form-alert" role="alert">
                  <Icon name="info" size={18} />
                  {copy.errorSummary}
                </p>
              )}

              {REQUEST_FIELDS.map((field) => {
                const fieldCopy = copy.fields[field];
                const error = touched[field] ? errors[field] : undefined;
                const id = fieldId(field);
                const describedBy = [error ? `${id}-error` : null, fieldCopy.hint ? `${id}-hint` : null]
                  .filter(Boolean)
                  .join(" ");
                const common = {
                  id,
                  name: field,
                  value: values[field],
                  placeholder: fieldCopy.placeholder,
                  "aria-invalid": error ? true : undefined,
                  "aria-describedby": describedBy || undefined,
                  required: true,
                  onBlur: () => handleBlur(field),
                };

                return (
                  <div key={field} className="field" data-invalid={error ? "true" : undefined}>
                    <label htmlFor={id}>{fieldCopy.label}</label>
                    {field === "comment" ? (
                      <textarea
                        {...common}
                        ref={(node) => {
                          fieldRefs.current.comment = node;
                        }}
                        rows={4}
                        maxLength={REQUEST_LIMITS.comment.max}
                        onChange={(event) => handleChange(field, event.target.value)}
                      />
                    ) : (
                      <input
                        {...common}
                        ref={(node) => {
                          fieldRefs.current[field] = node;
                        }}
                        type={field === "phone" ? "tel" : "text"}
                        inputMode={field === "phone" ? "tel" : undefined}
                        autoComplete={field === "phone" ? "tel" : "name"}
                        maxLength={field === "phone" ? 30 : REQUEST_LIMITS.name.max}
                        onChange={(event) => handleChange(field, event.target.value)}
                      />
                    )}
                    {fieldCopy.hint && !error && (
                      <p id={`${id}-hint`} className="field__hint">
                        {fieldCopy.hint}
                      </p>
                    )}
                    {error && (
                      <p id={`${id}-error`} className="field__error">
                        {copy.errors[field][error]}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="field field--trap" aria-hidden="true">
                <label htmlFor={`${formId}-website`}>{copy.honeypotLabel}</label>
                <input id={`${formId}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              {serverError && (
                <p className="form-alert" role="alert">
                  <Icon name="info" size={18} />
                  {copy.serverErrors[serverError]}
                </p>
              )}

              <button type="submit" className="btn btn--primary request__submit" disabled={status === "submitting"}>
                {status === "submitting" ? copy.submitting : copy.submit}
                {status !== "submitting" && <Icon name="arrowRight" size={18} />}
              </button>
              <p className="request__privacy">{copy.privacy}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
