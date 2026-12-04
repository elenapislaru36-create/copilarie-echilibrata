"use client";

import type {
  BookShelf,
  CategoryContent,
  CategoryMeta,
  NutritionDetails,
  ScreenGuide,
  Stage,
  UiCopy,
} from "@/content/types";
import { format } from "@/lib/format";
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
              <CategoryBlock key={meta.id} meta={meta} content={stage.categories[meta.id]} copy={copy} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

type ExplorerCopy = UiCopy["explorer"];

function CategoryBlock({
  meta,
  content,
  copy,
}: {
  meta: CategoryMeta;
  content: CategoryContent;
  copy: ExplorerCopy;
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

      {content.screenTime && <ScreenTime guides={content.screenTime} title={copy.screenTimeTitle} />}
      {content.nutrition && <NutritionExtras details={content.nutrition} copy={copy} />}
      {content.books && <BookShelves shelves={content.books} copy={copy} />}

      <p className="tip">
        <Icon name="sparkle" size={20} />
        <span>
          <strong>{copy.tipLabel}</strong> {content.tip}
        </span>
      </p>
      {content.basedOn && (
        <p className="based-on">
          <Icon name="info" size={16} />
          <span>
            <strong>{copy.basedOnLabel}</strong> {content.basedOn} · <a href="#surse">{copy.sourcesLink}</a>
          </span>
        </p>
      )}
    </article>
  );
}

function ScreenTime({ guides, title }: { guides: ScreenGuide[]; title: string }) {
  return (
    <div className="extra">
      <h5 className="extra__title">{title}</h5>
      <dl className="screen-time">
        {guides.map((guide) => (
          <div key={guide.label} className="screen-time__row">
            <dt>{guide.label}</dt>
            <dd>{guide.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function NutritionExtras({ details, copy }: { details: NutritionDetails; copy: ExplorerCopy }) {
  return (
    <>
      <div className="extra">
        <h5 className="extra__title">{copy.nutrientsTitle}</h5>
        <ul className="nutrients">
          {details.nutrients.map((nutrient) => (
            <li key={nutrient.name} className="nutrient">
              <strong className="nutrient__name">{nutrient.name}</strong>
              <span className="nutrient__why">{nutrient.why}</span>
              <span className="nutrient__src">
                <em>{copy.nutrientSourcesLabel}</em> {nutrient.sources}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="extra extra--limit">
        <h5 className="extra__title">{copy.limitTitle}</h5>
        <ul className="limit-list">
          {details.limit.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="extra">
        <h5 className="extra__title">{copy.recipesTitle}</h5>
        <p className="extra__lead">{copy.recipesLead}</p>
        <div className="xcards">
          {details.recipes.map((recipe) => (
            <details key={recipe.title} className="xcard">
              <summary>
                <span className="xcard__head">
                  <span className="xcard__title">{recipe.title}</span>
                  <span className="xcard__meta">
                    <Icon name="clock" size={15} />
                    {recipe.time} · {recipe.yield}
                  </span>
                </span>
                <span className="xcard__icon">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <div className="xcard__body">
                <p className="xcard__desc">{recipe.description}</p>
                <div className="recipe">
                  <div>
                    <h6>{copy.ingredientsTitle}</h6>
                    <ul className="recipe__ingredients">
                      {recipe.ingredients.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h6>{copy.stepsTitle}</h6>
                    <ol className="recipe__steps">
                      {recipe.steps.map((step, index) => (
                        <li key={index}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
                {recipe.note && (
                  <p className="recipe__note">
                    <Icon name="info" size={16} />
                    <span>{recipe.note}</span>
                  </p>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </>
  );
}

function BookShelves({ shelves, copy }: { shelves: BookShelf[]; copy: ExplorerCopy }) {
  return (
    <div className="extra">
      <h5 className="extra__title">{copy.booksTitle}</h5>
      <p className="extra__lead">{copy.booksLead}</p>
      <div className="xcards">
        {shelves.map((shelf) => (
          <details key={shelf.title} className="xcard">
            <summary>
              <span className="xcard__head">
                <span className="xcard__title">{shelf.title}</span>
                <span className="xcard__meta">
                  <Icon name="book" size={15} />
                  {format(copy.booksCount, { count: shelf.books.length })}
                </span>
              </span>
              <span className="xcard__icon">
                <Icon name="plus" size={18} />
              </span>
            </summary>
            <div className="xcard__body">
              <ul className="book-list">
                {shelf.books.map((book) => (
                  <li key={`${book.title}-${book.author}`} className="book">
                    <span className="book__title">{book.title}</span>
                    <span className="book__author">{book.author}</span>
                    <span className="book__note">{book.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ))}
      </div>
      <p className="extra__note">{copy.booksNote}</p>
    </div>
  );
}
