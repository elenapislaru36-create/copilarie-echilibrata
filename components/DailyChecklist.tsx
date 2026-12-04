"use client";

import { useEffect, useState } from "react";
import type { Stage, StageId, UiCopy } from "@/content/types";
import { format } from "@/lib/format";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";
import { useStage } from "./StageProvider";
import { StageTabs } from "./StageTabs";

/*
 * Iterația 1: bifările se păstrează în localStorage.
 * Iterația 2 (Supabase): aceeași structură poate fi salvată în contul părintelui.
 */
type ChecklistStore = Partial<Record<StageId, { date: string; done: string[] }>>;

const STORAGE_KEY = "copilarie-echilibrata:rutina:v1";

function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function readStore(): ChecklistStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ChecklistStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: ChecklistStore) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Modul privat sau stocare plină: lista funcționează în continuare, doar fără salvare.
  }
}

export function DailyChecklist({ copy, stages }: { copy: UiCopy["checklist"]; stages: Stage[] }) {
  const { stage: stageId } = useStage();
  const stage = stages.find((item) => item.id === stageId) ?? stages[0];
  const [store, setStore] = useState<ChecklistStore>({});

  useEffect(() => {
    setStore(readStore());
  }, []);

  const entry = store[stage.id];
  const done = new Set(entry && entry.date === todayKey() ? entry.done : []);
  const total = stage.checklist.reduce((sum, group) => sum + group.items.length, 0);
  const count = stage.checklist.reduce(
    (sum, group, groupIndex) =>
      sum + group.items.filter((_, itemIndex) => done.has(`${groupIndex}-${itemIndex}`)).length,
    0,
  );
  const percent = total === 0 ? 0 : Math.round((count / total) * 100);

  const message =
    count === 0
      ? copy.messages.empty
      : percent === 100
        ? copy.messages.complete
        : percent >= 50
          ? copy.messages.half
          : copy.messages.started;

  const update = (nextDone: Set<string>) => {
    const next: ChecklistStore = {
      ...store,
      [stage.id]: { date: todayKey(), done: Array.from(nextDone) },
    };
    setStore(next);
    writeStore(next);
  };

  const toggle = (key: string) => {
    const next = new Set(done);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    update(next);
  };

  return (
    <section id="rutina" className="section section--sand" aria-labelledby="rutina-title">
      <div className="container">
        <SectionHeading id="rutina-title" copy={copy} />

        <StageTabs stages={stages} idPrefix="rutina" panelId="rutina-panel" label={copy.tabsLabel} />

        <div id="rutina-panel" role="tabpanel" aria-labelledby={`rutina-tab-${stage.id}`} data-stage={stage.id}>
          <div className="progress-card">
            <div className="progress">
              <div className="progress__meta">
                <span>{format(copy.progress, { done: count, total })}</span>
                <span className="progress__percent">{percent}%</span>
              </div>
              <div
                className="progress__bar"
                role="progressbar"
                aria-label={copy.progressLabel}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
              >
                <div className="progress__fill" style={{ width: `${percent}%` }} />
              </div>
              <p className="progress__message" aria-live="polite">
                {message}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => update(new Set())}
              disabled={count === 0}
            >
              <Icon name="refresh" size={18} />
              {copy.reset}
            </button>
          </div>

          <div className="checklist">
            {stage.checklist.map((group, groupIndex) => {
              const titleId = `rutina-${stage.id}-group-${groupIndex}`;
              return (
                <div key={group.moment} className="check-group" role="group" aria-labelledby={titleId}>
                  <h3 id={titleId} className="check-group__title">
                    <span className="check-group__icon">
                      <Icon name={group.icon} size={20} />
                    </span>
                    {group.moment}
                  </h3>
                  {group.items.map((item, itemIndex) => {
                    const key = `${groupIndex}-${itemIndex}`;
                    const inputId = `rutina-${stage.id}-${key}`;
                    return (
                      <label key={key} className="check-item" htmlFor={inputId}>
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={done.has(key)}
                          onChange={() => toggle(key)}
                        />
                        <span>{item}</span>
                      </label>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <p className="checklist__note">
            <Icon name="info" size={18} />
            {copy.note}
          </p>
        </div>
      </div>
    </section>
  );
}
