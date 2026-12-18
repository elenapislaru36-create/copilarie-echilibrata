"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  recognizeDocument,
  saveDocumentClient,
  type FileErrorCode,
  type SaveDocumentState,
} from "@/app/admin/crm/document/actions";
import type { CrmCopy } from "@/content/types";
import {
  DOCUMENT_ACCEPT,
  DOCUMENT_MAX_BYTES,
  EMPTY_QUESTIONNAIRE,
  QUESTIONNAIRE_LIMITS,
  isDocumentMimeType,
  type QuestionnaireField,
  type QuestionnaireValues,
} from "@/lib/documents";
import { RECOGNITION_CONSENT_FIELD, type RecognitionProvider } from "@/lib/recognition-consent";

/*
 * Pasul 1: administratorul alege fotografia sau PDF-ul; dacă recunoașterea e configurată și a bifat
 * acordul părintelui, serverul o trimite la AI (fără să salveze nimic). Fără acord se poate completa
 * de mână: atunci fotografia nu pleacă nicăieri.
 * Pasul 2: ecranul de verificare. Fișierul stă în memoria browserului și se trimite din nou
 * abia la „Salvează clientul”, ca să nu rămână fișiere urcate dacă administratorul renunță.
 */

/**
 * Fotografiile mari de pe telefon se micșorează înainte de trimitere: cel mult 3 MB, ca după
 * codarea base64 (+33%) să încapă în limita de 5 MB a imaginilor la Claude API.
 */
const IMAGE_TARGET_BYTES = 3 * 1024 * 1024;
const IMAGE_MAX_SIDE = 2400;

type PickError = FileErrorCode | "unreadable";
type Notice = "notQuestionnaire" | "busy" | "recognitionError" | "consentRequired" | null;

async function prepareFile(file: File): Promise<File> {
  if (file.type === "application/pdf" || file.size <= IMAGE_TARGET_BYTES) return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.88, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= IMAGE_TARGET_BYTES) {
      const name = file.name.replace(/\.[^.]*$/, "") + ".jpg";
      return new File([blob], name, { type: "image/jpeg" });
    }
  }
  throw new Error("too-big");
}

export function DocumentUpload({
  copy,
  fieldErrors,
  recognitionProvider,
}: {
  copy: CrmCopy["document"];
  fieldErrors: CrmCopy["form"]["errors"];
  recognitionProvider: RecognitionProvider | null;
}) {
  const recognitionConfigured = recognitionProvider !== null;
  const [file, setFile] = useState<File | null>(null);
  const [pickError, setPickError] = useState<PickError | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [preparing, setPreparing] = useState(false);
  // Acordul e pentru un singur părinte: se golește la fiecare fotografie nouă și la „Renunță”.
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<"pick" | "review">("pick");
  const [values, setValues] = useState<QuestionnaireValues>(EMPTY_QUESTIONNAIRE);
  const [extracted, setExtracted] = useState<QuestionnaireValues | null>(null);
  const [saveState, setSaveState] = useState<SaveDocumentState | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [recognizing, startRecognize] = useTransition();
  const [saving, startSave] = useTransition();

  useEffect(() => {
    if (!file || file.type === "application/pdf") {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setNotice(null);
    setPickError(null);
    setFile(null);
    setConsent(false);
    const picked = event.target.files?.[0];
    if (!picked) return;
    if (!isDocumentMimeType(picked.type)) {
      setPickError("type");
      return;
    }

    setPreparing(true);
    try {
      const prepared = await prepareFile(picked);
      if (prepared.size > DOCUMENT_MAX_BYTES) setPickError("size");
      else setFile(prepared);
    } catch {
      setPickError("unreadable");
    } finally {
      setPreparing(false);
    }
  }

  function openReview(fields: QuestionnaireValues, fromClaude: boolean) {
    setValues(fields);
    setExtracted(fromClaude ? fields : null);
    setSaveState(null);
    setPhase("review");
  }

  function handleRecognize(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    if (!file) {
      setPickError("missing");
      return;
    }
    if (!recognitionProvider) {
      openReview(EMPTY_QUESTIONNAIRE, false);
      return;
    }
    if (!consent) {
      setNotice("consentRequired");
      return;
    }

    startRecognize(async () => {
      const formData = new FormData();
      formData.set("file", file);
      formData.set(RECOGNITION_CONSENT_FIELD, recognitionProvider);
      try {
        const result = await recognizeDocument(formData);
        switch (result.status) {
          case "ok":
            openReview(result.fields, true);
            break;
          case "not_configured":
            openReview(EMPTY_QUESTIONNAIRE, false);
            break;
          case "consent_required":
            setNotice("consentRequired");
            break;
          case "invalid_file":
            setPickError(result.error);
            break;
          case "not_questionnaire":
            // Nu se salvează nimic: administratorul alege altă fotografie.
            setFile(null);
            setConsent(false);
            setInputKey((key) => key + 1);
            setNotice("notQuestionnaire");
            break;
          case "busy":
            setNotice("busy");
            break;
          default:
            setNotice("recognitionError");
        }
      } catch (error) {
        // Redirecționarea Next.js (de ex. la login) nu e o eroare: o lăsăm să treacă.
        unstable_rethrow(error);
        setNotice("recognitionError");
      }
    });
  }

  /** Fără AI: ecranul de verificare gol, fotografia nu se trimite nicăieri până la „Salvează clientul”. */
  function handleManual() {
    setNotice(null);
    if (!file) {
      setPickError("missing");
      return;
    }
    openReview(EMPTY_QUESTIONNAIRE, false);
  }

  function handleCancel() {
    setPhase("pick");
    setFile(null);
    setConsent(false);
    setValues(EMPTY_QUESTIONNAIRE);
    setExtracted(null);
    setSaveState(null);
    setNotice(null);
    setPickError(null);
    setInputKey((key) => key + 1);
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.set("file", file);
    for (const [field, value] of Object.entries(values)) formData.set(field, value);
    if (extracted) formData.set("extracted", JSON.stringify(extracted));

    startSave(async () => {
      try {
        // La succes, serverul trimite direct la fișa clientului.
        const result = await saveDocumentClient(formData);
        setSaveState(result);
      } catch (error) {
        // După salvare, redirect() din acțiune ajunge aici ca eroare NEXT_REDIRECT: Next.js o folosește
        // ca să deschidă fișa clientului, deci o dăm mai departe și nu afișăm „Nu am putut salva”.
        unstable_rethrow(error);
        setSaveState({ errors: {}, saveError: true });
      }
    });
  }

  if (phase === "pick") {
    return (
      <form onSubmit={handleRecognize} className="admin-card request__form crm-form" noValidate>
        {!recognitionConfigured && (
          <p className="doc-note" role="status">
            {copy.notConfigured}
          </p>
        )}
        {notice && (
          <p className="form-alert" role="alert">
            {notice === "consentRequired" ? copy.consent.required : copy[notice]}
          </p>
        )}

        <div className="field" data-invalid={pickError ? "true" : undefined}>
          <label htmlFor="doc-file">{copy.file}</label>
          <input
            key={inputKey}
            id="doc-file"
            name="file"
            type="file"
            accept={DOCUMENT_ACCEPT}
            onChange={handleFileChange}
            disabled={recognizing}
            aria-invalid={pickError ? true : undefined}
            aria-describedby={pickError ? "doc-file-error" : "doc-file-hint"}
          />
          {pickError ? (
            <span id="doc-file-error" className="field__error">
              {copy.fileErrors[pickError]}
            </span>
          ) : (
            <span id="doc-file-hint" className="field__hint">
              {preparing ? copy.preparing : copy.fileHint}
            </span>
          )}
        </div>

        {recognitionProvider && (
          <label className="doc-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => {
                setConsent(event.target.checked);
                setNotice(null);
              }}
              disabled={recognizing}
            />
            <span>{copy.consent[recognitionProvider]}</span>
          </label>
        )}

        <div className="doc-review__actions">
          <button
            type="submit"
            className="btn btn--primary"
            disabled={!file || preparing || recognizing || (recognitionConfigured && !consent)}
          >
            {recognizing ? copy.recognizing : recognitionConfigured ? copy.recognize : copy.continueManual}
          </button>
          {recognitionConfigured && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={handleManual}
              disabled={!file || preparing || recognizing}
            >
              {copy.manualNoAi}
            </button>
          )}
        </div>
      </form>
    );
  }

  const errors = saveState?.errors ?? {};
  const hasErrors = Object.keys(errors).length > 0 || Boolean(saveState?.fileError);

  const errorText = (field: QuestionnaireField): string | null => {
    const code = errors[field];
    if (!code) return null;
    if (field === "nume_parinte") return fieldErrors.name[code];
    if (field === "telefon") return fieldErrors.phone[code];
    return copy.tooLong;
  };

  const renderField = (field: QuestionnaireField, multiline = false) => {
    const error = errorText(field);
    const id = `doc-${field}`;
    const hint = field === "telefon" ? copy.phoneHint : null;
    const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
    const common = {
      id,
      name: field,
      value: values[field],
      maxLength: QUESTIONNAIRE_LIMITS[field],
      autoComplete: "off",
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValues((current) => ({ ...current, [field]: event.target.value })),
    };

    return (
      <div className="field" data-invalid={error ? "true" : undefined}>
        <label htmlFor={id}>{copy.fields[field]}</label>
        {multiline ? (
          <textarea {...common} />
        ) : (
          <input {...common} type={field === "telefon" ? "tel" : "text"} required={field === "nume_parinte"} />
        )}
        {error ? (
          <span id={`${id}-error`} className="field__error">
            {error}
          </span>
        ) : (
          hint && (
            <span id={`${id}-hint`} className="field__hint">
              {hint}
            </span>
          )
        )}
      </div>
    );
  };

  return (
    <div className="doc-review">
      <figure className="admin-card doc-review__preview">
        <figcaption className="admin-detail__label">{copy.preview}</figcaption>
        {previewUrl ? (
          <img src={previewUrl} alt={copy.preview} />
        ) : (
          <p className="doc-review__pdf">
            <strong>{copy.pdfPreview}</strong>
            <span>{file?.name}</span>
          </p>
        )}
      </figure>

      <form onSubmit={handleSave} className="admin-card request__form doc-review__form" noValidate>
        <div>
          <h2>{copy.reviewTitle}</h2>
          <p className="admin-lead">{extracted ? copy.reviewLead : copy.reviewLeadManual}</p>
        </div>

        {(hasErrors || saveState?.saveError) && (
          <p className="form-alert" role="alert">
            {saveState?.fileError
              ? copy.fileErrors[saveState.fileError]
              : saveState?.saveError
                ? copy.saveError
                : copy.errorSummary}
          </p>
        )}

        {renderField("nume_parinte")}
        {renderField("telefon")}
        {renderField("nume_copil")}
        {renderField("varsta_copil")}
        {renderField("ingrijorare", true)}
        {renderField("de_unde_a_aflat")}

        <div className="doc-review__actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? copy.saving : copy.save}
          </button>
          <button type="button" className="btn btn--ghost" onClick={handleCancel} disabled={saving}>
            {copy.cancel}
          </button>
        </div>
      </form>
    </div>
  );
}
