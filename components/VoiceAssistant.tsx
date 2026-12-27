"use client";

import { useEffect, useRef, useState } from "react";
import type { Conversation } from "@elevenlabs/client";
import type { UiCopy } from "@/content/types";
import { voiceSection } from "@/lib/voice";
import { Icon } from "./Icon";

type Session = Awaited<ReturnType<typeof Conversation.startSession>>;
type Status = "idle" | "connecting" | "listening" | "speaking";
type Problem = keyof UiCopy["voice"]["problems"];

/** Derulează pagina la secțiunea cerută. Agentul citește răspunsul și îl spune părintelui. */
function showSection(value: unknown, copy: UiCopy["voice"]): string {
  const id = voiceSection(value);
  const target = id && document.getElementById(id);
  if (!id || !target) return copy.tool.missing;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  return copy.tool.opened.replace("{section}", copy.tool.sections[id]);
}

/** Butonul „Vorbiți cu noi” și panoul convorbirii. Pagina nu se reîncarcă, deci convorbirea continuă la derulare. */
export function VoiceAssistant({ agentId, copy }: { agentId: string; copy: UiCopy["voice"] }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState<Problem | null>(null);
  const session = useRef<Session | null>(null);
  /** Numărul pornirii curente: o conexiune care se deschide după „Încheiați” se închide imediat. */
  const attempt = useRef(0);
  const openButton = useRef<HTMLButtonElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);

  const active = status !== "idle";

  function stop() {
    attempt.current += 1;
    const current = session.current;
    session.current = null;
    setStatus("idle");
    void current?.endSession().catch(() => undefined);
  }

  useEffect(
    () => () => {
      attempt.current += 1;
      void session.current?.endSession().catch(() => undefined);
    },
    [],
  );

  useEffect(() => {
    if (open) startButton.current?.focus();
  }, [open]);

  async function start() {
    const mine = ++attempt.current;
    const isCurrent = () => attempt.current === mine;
    setProblem(null);
    // Fără „sampleRate” (de exemplu în Firefox) sunetul nu pornește, dar conexiunea ar consuma
    // una dintre convorbirile zilei. Verificăm înainte să ne conectăm.
    if (!navigator.mediaDevices?.getSupportedConstraints().sampleRate) {
      setProblem("browser");
      return;
    }
    setStatus("connecting");

    try {
      // Biblioteca se descarcă abia acum, nu la deschiderea paginii.
      const { Conversation } = await import("@elevenlabs/client");
      if (!isCurrent()) return;
      const started = await Conversation.startSession({
        agentId,
        connectionType: "websocket",
        workletPaths: {
          rawAudioProcessor: "/voce/rawAudioProcessor.js",
          audioConcatProcessor: "/voce/audioConcatProcessor.js",
        },
        // Browserele fără „sampleRate” ar descărca un modul de pe alt site. Nu îl permitem:
        // acolo pornirea dă eroare, iar panoul propune reîncărcarea paginii sau formularul.
        libsampleratePath: "/voce/indisponibil.js",
        clientTools: {
          arata_sectiunea: (parameters: { sectiune?: unknown }) => showSection(parameters?.sectiune, copy),
        },
        onModeChange: ({ mode }) => {
          if (isCurrent()) setStatus(mode === "speaking" ? "speaking" : "listening");
        },
        onDisconnect: (details) => {
          if (!isCurrent()) return;
          attempt.current += 1;
          session.current = null;
          setStatus("idle");
          if (details.reason === "error") {
            const timeUp = details.context.type === "max_duration_exceeded";
            setProblem(timeUp ? "timeLimit" : "connection");
          }
        },
      });
      if (!isCurrent()) {
        void started.endSession().catch(() => undefined);
        return;
      }
      session.current = started;
      setStatus((value) => (value === "connecting" ? "listening" : value));
    } catch (error) {
      if (!isCurrent()) return;
      attempt.current += 1;
      setStatus("idle");
      const name = error instanceof Error ? error.name : "";
      setProblem(name === "NotAllowedError" || name === "NotFoundError" ? "microphone" : "connection");
    }
  }

  function close() {
    if (active) stop();
    setOpen(false);
    setProblem(null);
    requestAnimationFrame(() => openButton.current?.focus({ preventScroll: true }));
  }

  if (!open) {
    return (
      <button ref={openButton} type="button" className="voice-open btn btn--primary" onClick={() => setOpen(true)}>
        <Icon name="mic" size={20} />
        {copy.open}
      </button>
    );
  }

  return (
    <section
      className="voice"
      aria-labelledby="voce-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <div className="voice__head">
        <h2 id="voce-title">{copy.title}</h2>
        <button type="button" className="voice__close" aria-label={copy.close} onClick={close}>
          <Icon name="close" size={20} />
        </button>
      </div>

      <p className="voice__status" role="status" data-status={status}>
        {active ? copy.status[status] : problem ? copy.problems[problem] : copy.lead}
      </p>

      {active ? (
        <button type="button" className="btn btn--ghost" onClick={stop}>
          {copy.stop}
        </button>
      ) : (
        <>
          <p className="voice__privacy">
            {copy.privacy} <a href="#cerere" onClick={close}>{copy.formLink}</a>
          </p>
          <button ref={startButton} type="button" className="btn btn--primary" onClick={start}>
            <Icon name="mic" size={20} />
            {copy.start}
          </button>
        </>
      )}
    </section>
  );
}
