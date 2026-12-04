"use client";

import type { CategoryContent, CategoryMeta, Stage, UiCopy } from "@/content/types";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";
import { EXPLORER_SECTION_ID, useStage } from "./StageProvider";
import { StageTabs } from "./StageTabs";

interface StageExplorerProps {
  copy: UiCopy["explorer"];
  stages: Stage[];
  categories: CategoryMeta[];
}

export function StageExplorer({ copy, stages, categories }: StageExplorerProps) {
  const { stage: stageId, category, setCategory } = useStage();
  const stage = stages.find((item) => item.id === stageId) ?? stages[0];
  const visible = category === "all" ? categories : categories.filter((item) => item.id === category);

  return (
    <section id={EXPLORER_SECTION_ID} className="section" aria-labelledby="etape-title">
      <div className="container">
        <SectionHeading id="etape-title" copy={copy} />

        <StageTabs stages={stages} idPrefix="etape" panelId="etape-panel" label={copy.tabsLabel} />

        <div
          id="etape-panel"
          role="tabpanel"
          aria-labelledby={`etape-tab-${stage.id}`}
          className="stage-panel"
          data-stage={stage.id}
        >
          <div className="stage-intro fade-in" key={stage.id}>
            <div>
              <span className="stage-intro__range">{stage.range}</span>
              <h3>{stage.name}</h3>
              <p>{stage.summary}</p>
              <ul className="focus">
                {stage.focus.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <dl className="glance">
              {stage.glance.map((item) => (
                <div key={item.label} className="glance__item">
                  <dt>
                    <Icon name={item.icon} size={18} />
                    {item.label}
                  </dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="filter" role="group" aria-label={copy.filterGroupLabel}>
            <span className="filter__label" aria-hidden="true">
              {copy.filterLabel}
            </span>
            <button
              type="button"
              className="chip"
              aria-pressed={category === "all"}
              onClick={() => setCategory("all")}
            >
              {copy.all}
            </button>
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                className="chip"
                data-cat={item.id}
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </button>
            ))}
          </div>

          <div className="cat-list fade-in" key={`${stage.id}-${category}`}>
            {visible.map((meta) => (
              <CategoryBlock
                key={meta.id}
                meta={meta}
                content={stage.categories[meta.id]}
                tipLabel={copy.tipLabel}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CategoryBlock({
  meta,
  content,
  tipLabel,
}: {
  meta: CategoryMeta;
  content: CategoryContent;
  tipLabel: string;
}) {
  return (
    <article className="cat-block" data-cat={meta.id}>
      <header className="cat-block__head">
        <span className="cat-block__icon">
          <Icon name={meta.icon} size={24} />
        </span>
        <div>
          <h4>{meta.pillarTitle}</h4>
          <p>{content.intro}</p>
        </div>
      </header>
      <div className="groups">
        {content.groups.map((group) => (
          <div key={group.title} className="group">
            <h5>{group.title}</h5>
            <ul>
              {group.items.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="tip">
        <Icon name="sparkle" size={20} />
        <span>
          <strong>{tipLabel}</strong> {content.tip}
        </span>
      </p>
    </article>
  );
}
