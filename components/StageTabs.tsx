"use client";

import { useRef, type KeyboardEvent } from "react";
import type { Stage } from "@/content/types";
import { useStage } from "./StageProvider";

interface StageTabsProps {
  stages: Stage[];
  idPrefix: string;
  panelId: string;
  label: string;
}

/** Taburi accesibile (săgeți, Home, End) pentru alegerea etapei de vârstă. */
export function StageTabs({ stages, idPrefix, panelId, label }: StageTabsProps) {
  const { stage: activeStage, selectStage } = useStage();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = stages.findIndex((stage) => stage.id === activeStage);
    const last = stages.length - 1;
    let next: number | null = null;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = current === last ? 0 : current + 1;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = current === 0 ? last : current - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;
    if (next === null) return;

    event.preventDefault();
    selectStage(stages[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="tabs" onKeyDown={onKeyDown}>
      {stages.map((stage, index) => {
        const selected = stage.id === activeStage;
        return (
          <button
            key={stage.id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${stage.id}`}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            className="tab"
            data-stage={stage.id}
            onClick={() => selectStage(stage.id)}
          >
            <span className="tab__range">{stage.range}</span>
            <span className="tab__name">{stage.shortName}</span>
          </button>
        );
      })}
    </div>
  );
}
