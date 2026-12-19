"use client";

import { useState } from "react";
import type { MiniAppCopy } from "@/content/types";
import { formatDateTime } from "@/lib/datetime";
import {
  MINIAPP_IMAGE_PROMPT_MAX,
  MINIAPP_IMAGE_PROMPT_MIN,
  MINIAPP_IMAGE_STYLES,
  MINIAPP_IMAGES_PER_DAY,
  type MiniAppImage,
  type MiniAppImageResponse,
  type MiniAppImageStyle,
} from "@/lib/miniapp";

interface Props {
  copy: MiniAppCopy["image"];
  initData: string;
  initialImages: MiniAppImage[];
  initialLeft: number;
  onUnauthorized: () => void;
}

/** Fila „Ilustrație” din Mini App: generare pe server, istoria utilizatorului și limita de 5 pe zi. */
export function MiniAppImages({ copy, initData, initialImages, initialLeft, onUnauthorized }: Props) {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<MiniAppImageStyle>("watercolor");
  const [images, setImages] = useState(initialImages);
  const [left, setLeft] = useState(initialLeft);
  const [latest, setLatest] = useState<MiniAppImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const limitReached = left <= 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const text = prompt.trim();
    if (text.length < MINIAPP_IMAGE_PROMPT_MIN || text.length > MINIAPP_IMAGE_PROMPT_MAX) {
      setError(copy.errors.prompt);
      return;
    }
    if (limitReached) {
      setError(copy.errors.dailyLimit);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/tg/imagine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData, prompt: text, style }),
      });
      const result = (await response.json()) as MiniAppImageResponse;
      if (result.ok) {
        setImages(result.images);
        setLatest(result.image);
        setLeft(result.imagesLeft);
        setPrompt("");
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success");
        return;
      }
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("error");
      if (typeof result.imagesLeft === "number") setLeft(result.imagesLeft);
      if (result.error === "unauthorized") onUnauthorized();
      else if (result.error === "validation") setError(copy.errors.prompt);
      else if (result.error === "blocked") setError(copy.errors.blocked);
      else if (result.error === "daily_limit") setError(copy.errors.dailyLimit);
      else if (result.error === "busy") setError(copy.errors.busy);
      else if (result.error === "attempts") setError(copy.errors.attempts);
      else if (result.error === "global_limit") setError(copy.errors.globalLimit);
      else if (result.error === "generation") setError(copy.errors.generation);
      else setError(copy.errors.server);
    } catch {
      setError(copy.errors.server);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="tg-card tg-form" onSubmit={handleSubmit} noValidate>
        <div>
          <h2>{copy.title}</h2>
          <p className="tg-muted">{copy.lead}</p>
        </div>

        <div className="field" data-invalid={error === copy.errors.prompt || error === copy.errors.blocked ? "true" : undefined}>
          <label htmlFor="tg-image-prompt">{copy.promptLabel}</label>
          <textarea
            id="tg-image-prompt"
            value={prompt}
            maxLength={MINIAPP_IMAGE_PROMPT_MAX}
            placeholder={copy.promptPlaceholder}
            onChange={(event) => setPrompt(event.target.value)}
            disabled={busy}
            aria-describedby="tg-image-prompt-hint"
          />
          <span id="tg-image-prompt-hint" className="field__hint">
            {copy.promptHint}
          </span>
        </div>

        <fieldset className="tg-choices">
          <legend>{copy.styleLegend}</legend>
          <div className="tg-choices__list tg-choices__list--three">
            {MINIAPP_IMAGE_STYLES.map((value) => (
              <label key={value} className="tg-chip">
                <input
                  type="radio"
                  name="image-style"
                  value={value}
                  checked={style === value}
                  onChange={() => setStyle(value)}
                  disabled={busy}
                />
                <span>{copy.styles[value]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary tg-form__submit" disabled={busy || limitReached}>
          {busy ? copy.generating : copy.submit}
        </button>
        <p className="tg-muted tg-center" aria-live="polite">
          {limitReached
            ? copy.errors.dailyLimit
            : copy.left.replace("{n}", String(left)).replace("{max}", String(MINIAPP_IMAGES_PER_DAY))}
        </p>
      </form>

      {latest?.url && (
        <section className="tg-card tg-result" role="status">
          <h2>{copy.resultTitle}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element -- link semnat din Supabase, temporar */}
          <img src={latest.url} alt={latest.prompt} width={768} height={768} />
          <p className="tg-muted">{latest.prompt}</p>
          <a className="btn btn--ghost" href={latest.url} target="_blank" rel="noreferrer">
            {copy.open}
          </a>
        </section>
      )}

      <section className="tg-card">
        <h2>{copy.historyTitle}</h2>
        {images.length === 0 ? (
          <p className="tg-muted">{copy.historyEmpty}</p>
        ) : (
          <ul className="tg-gallery">
            {images.map((item) => (
              <li key={item.id}>
                {item.url ? (
                  <a href={item.url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- link semnat din Supabase, temporar */}
                    <img src={item.url} alt={item.prompt} width={240} height={240} loading="lazy" />
                  </a>
                ) : (
                  <div className="tg-gallery__missing" />
                )}
                <strong>{item.prompt}</strong>
                <span>
                  {copy.styles[item.style]} · {formatDateTime(item.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
