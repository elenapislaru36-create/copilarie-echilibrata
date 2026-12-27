"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MiniAppCopy } from "@/content/types";
import { MiniAppImages } from "./MiniAppImages";
import { formatDateTime } from "@/lib/datetime";
import {
  MINIAPP_AGES,
  MINIAPP_COMMENT_MAX,
  MINIAPP_TOPICS,
  type MiniAppAge,
  type MiniAppImage,
  type MiniAppRequest,
  type MiniAppSubmitResponse,
  type MiniAppTopic,
  type SessionResponse,
} from "@/lib/miniapp";

/* Doar ce folosim din https://telegram.org/js/telegram-web-app.js */
interface TelegramWebApp {
  initData: string;
  ready(): void;
  expand(): void;
  HapticFeedback?: { notificationOccurred(type: "success" | "error" | "warning"): void };
}
declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const BOT_URL = "https://t.me/copilarie_cereri_bot";

type Phase = "loading" | "outside" | "error" | "ready";
type FieldKey = "age" | "topic" | "phone" | "comment";

export function MiniApp({ copy }: { copy: MiniAppCopy }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [firstName, setFirstName] = useState("");
  const [requests, setRequests] = useState<MiniAppRequest[]>([]);
  const [images, setImages] = useState<MiniAppImage[]>([]);
  const [imagesLeft, setImagesLeft] = useState(0);
  const [tab, setTab] = useState<"request" | "image">("request");
  const [age, setAge] = useState<MiniAppAge | null>(null);
  const [topic, setTopic] = useState<MiniAppTopic | null>(null);
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const initData = useRef("");
  const started = useRef(false);

  const start = useCallback(async () => {
    if (started.current) return;
    started.current = true;

    const webApp = window.Telegram?.WebApp;
    // În afara Telegram nu există initData: nu cerem nimic de la server și nu arătăm nimic.
    if (!webApp?.initData) {
      setPhase("outside");
      return;
    }
    webApp.ready();
    webApp.expand();
    initData.current = webApp.initData;

    try {
      const response = await fetch("/api/tg/sesiune", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: webApp.initData }),
      });
      const result = (await response.json()) as SessionResponse;
      if (!result.ok) {
        setPhase(result.error === "unauthorized" ? "outside" : "error");
        return;
      }
      setFirstName(result.firstName);
      setRequests(result.requests);
      setImages(result.images);
      setImagesLeft(result.imagesLeft);
      setPhase("ready");
    } catch {
      setPhase("error");
    }
  }, []);

  // Dacă scriptul Telegram nu se încarcă (de ex. e blocat), nu rămânem la nesfârșit pe „Se deschide…”.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!started.current) void start();
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [start]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAlert(null);

    const nextErrors: Partial<Record<FieldKey, string>> = {};
    if (!age) nextErrors.age = copy.errors.age;
    if (!topic) nextErrors.topic = copy.errors.topic;
    if (comment.length > MINIAPP_COMMENT_MAX) nextErrors.comment = copy.errors.comment;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSending(true);
    try {
      const response = await fetch("/api/tg/cerere", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: initData.current, age, topic, phone, comment }),
      });
      const result = (await response.json()) as MiniAppSubmitResponse;
      if (result.ok) {
        setRequests(result.requests);
        setSent(true);
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success");
        return;
      }
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("error");
      if (result.error === "unauthorized") setPhase("outside");
      else if (result.error === "validation") {
        const fieldErrors: Partial<Record<FieldKey, string>> = {};
        for (const key of Object.keys(result.fields ?? {}) as FieldKey[]) fieldErrors[key] = copy.errors[key];
        setErrors(fieldErrors);
      } else if (result.error === "too_soon") setAlert(copy.errors.tooSoon);
      else if (result.error === "daily_limit") setAlert(copy.errors.dailyLimit);
      else if (result.error === "global_limit") setAlert(copy.errors.globalLimit);
      else setAlert(copy.errors.server);
    } catch {
      setAlert(copy.errors.server);
    } finally {
      setSending(false);
    }
  }

  function startAgain() {
    setSent(false);
    setAge(null);
    setTopic(null);
    setComment("");
    setErrors({});
    setAlert(null);
  }

  return (
    <main className="tg-app">
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={() => void start()} />

      {phase === "loading" && <p className="tg-app__status">{copy.loading}</p>}

      {phase === "outside" && (
        <section className="tg-card tg-outside">
          <h1>{copy.outside.title}</h1>
          <p>{copy.outside.text}</p>
          <a className="btn btn--primary" href={BOT_URL}>
            {copy.outside.openBot}
          </a>
        </section>
      )}

      {phase === "error" && (
        <p className="form-alert" role="alert">
          {copy.serverError}
        </p>
      )}

      {phase === "ready" && (
        <>
          <header className="tg-app__head">
            <h1>{copy.greeting.replace("{name}", firstName)}</h1>
            <p>{copy.lead}</p>
          </header>

          <div className="tg-tabs" role="tablist">
            {(["request", "image"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className="tg-tabs__tab"
                onClick={() => setTab(value)}
              >
                {copy.tabs[value]}
              </button>
            ))}
          </div>

          {tab === "image" ? (
            <MiniAppImages
              copy={copy.image}
              initData={initData.current}
              initialImages={images}
              initialLeft={imagesLeft}
              onUnauthorized={() => setPhase("outside")}
            />
          ) : sent ? (
            <section className="tg-card tg-success" role="status">
              <h2>{copy.success.title}</h2>
              <p>{copy.success.text}</p>
              <button type="button" className="btn btn--ghost" onClick={startAgain}>
                {copy.success.again}
              </button>
            </section>
          ) : (
            <form className="tg-card tg-form" onSubmit={handleSubmit} noValidate>
              {alert && (
                <p className="form-alert" role="alert">
                  {alert}
                </p>
              )}

              <fieldset className="tg-choices" aria-invalid={errors.age ? true : undefined}>
                <legend>{copy.ageLegend}</legend>
                <div className="tg-choices__list">
                  {MINIAPP_AGES.map((value) => (
                    <label key={value} className="tg-chip" data-stage={value}>
                      <input
                        type="radio"
                        name="age"
                        value={value}
                        checked={age === value}
                        onChange={() => setAge(value)}
                      />
                      <span>{copy.ages[value]}</span>
                    </label>
                  ))}
                </div>
                {errors.age && <span className="field__error">{errors.age}</span>}
              </fieldset>

              <fieldset className="tg-choices" aria-invalid={errors.topic ? true : undefined}>
                <legend>{copy.topicLegend}</legend>
                <div className="tg-choices__list">
                  {MINIAPP_TOPICS.map((value) => (
                    <label key={value} className="tg-chip">
                      <input
                        type="radio"
                        name="topic"
                        value={value}
                        checked={topic === value}
                        onChange={() => setTopic(value)}
                      />
                      <span>{copy.topics[value]}</span>
                    </label>
                  ))}
                </div>
                {errors.topic && <span className="field__error">{errors.topic}</span>}
              </fieldset>

              <div className="field" data-invalid={errors.phone ? "true" : undefined}>
                <label htmlFor="tg-phone">{copy.phone.label}</label>
                <input
                  id="tg-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-describedby="tg-phone-note"
                />
                <span id="tg-phone-note" className={errors.phone ? "field__error" : "field__hint"}>
                  {errors.phone ?? copy.phone.hint}
                </span>
              </div>

              <div className="field" data-invalid={errors.comment ? "true" : undefined}>
                <label htmlFor="tg-comment">{copy.comment.label}</label>
                <textarea
                  id="tg-comment"
                  value={comment}
                  maxLength={MINIAPP_COMMENT_MAX}
                  placeholder={copy.comment.placeholder}
                  onChange={(event) => setComment(event.target.value)}
                />
                {errors.comment && <span className="field__error">{errors.comment}</span>}
              </div>

              <button type="submit" className="btn btn--primary tg-form__submit" disabled={sending}>
                {sending ? copy.submitting : copy.submit}
              </button>
              <p className="request__privacy">{copy.privacy}</p>
            </form>
          )}

          {tab === "request" && (
            <section className="tg-card tg-mine">
            <h2>{copy.mine.title}</h2>
            {requests.length === 0 ? (
              <p className="tg-mine__empty">{copy.mine.empty}</p>
            ) : (
              <ul>
                {requests.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.summary}</strong>
                      <span>{formatDateTime(item.createdAt)}</span>
                    </div>
                    <span className="stage-badge" data-stage={item.stage}>
                      {copy.mine.stages[item.stage]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
