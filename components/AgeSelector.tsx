"use client";

import type { SectionCopy, Stage } from "@/content/types";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";
import { useStage } from "./StageProvider";

export function AgeSelector({ copy, stages }: { copy: SectionCopy & { cta: string }; stages: Stage[] }) {
  const { stage: activeStage, goToStage } = useStage();

  return (
    <section id="varsta" className="section section--tight" aria-labelledby="varsta-title">
      <div className="container">
        <SectionHeading id="varsta-title" copy={copy} />
        <div className="age-grid">
          {stages.map((stage) => (
            <a
              key={stage.id}
              href={`#etapa-${stage.id}`}
              className="age-card"
              data-stage={stage.id}
              data-active={stage.id === activeStage}
              onClick={(event) => {
                event.preventDefault();
                goToStage(stage.id);
              }}
            >
              <span className="age-card__range">{stage.range}</span>
              <span className="age-card__name">{stage.name}</span>
              <span className="age-card__text">{stage.tagline}</span>
              <span className="age-card__cta">
                {copy.cta}
                <Icon name="arrowRight" size={18} />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
