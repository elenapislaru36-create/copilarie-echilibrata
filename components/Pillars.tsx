"use client";

import type { CategoryMeta, SectionCopy } from "@/content/types";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";
import { useStage } from "./StageProvider";

export function Pillars({
  copy,
  categories,
}: {
  copy: SectionCopy & { cta: string };
  categories: CategoryMeta[];
}) {
  const { goToCategory } = useStage();

  return (
    <section id="piloni" className="section section--paper" aria-labelledby="piloni-title">
      <div className="container">
        <SectionHeading id="piloni-title" copy={copy} center />
        <div className="pillars">
          {categories.map((category) => (
            <article key={category.id} className="pillar" data-cat={category.id}>
              <span className="pillar__icon">
                <Icon name={category.icon} size={26} />
              </span>
              <h3>{category.pillarTitle}</h3>
              <p>{category.description}</p>
              <ul className="pillar__topics">
                {category.topics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ul>
              <button type="button" className="pillar__cta" onClick={() => goToCategory(category.id)}>
                {copy.cta}
                <Icon name="arrowRight" size={18} />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
