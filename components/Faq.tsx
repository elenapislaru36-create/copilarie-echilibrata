"use client";

import { useState } from "react";
import type { FaqItem, FaqTag, UiCopy } from "@/content/types";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";

export function Faq({ copy, items }: { copy: UiCopy["faq"]; items: FaqItem[] }) {
  const [filter, setFilter] = useState<FaqTag | "all">("all");
  const tags = Object.keys(copy.tagLabels) as FaqTag[];
  const visible = filter === "all" ? items : items.filter((item) => item.tags.includes(filter));

  return (
    <section id="intrebari" className="section" aria-labelledby="intrebari-title">
      <div className="container faq">
        <SectionHeading id="intrebari-title" copy={copy} center />

        <div className="filter filter--center" role="group" aria-label={copy.filterGroupLabel}>
          <button type="button" className="chip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            {copy.all}
          </button>
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="chip"
              aria-pressed={filter === tag}
              onClick={() => setFilter(tag)}
            >
              {copy.tagLabels[tag]}
            </button>
          ))}
        </div>

        <div className="faq__list">
          {visible.map((item) => (
            <details key={item.question} className="faq-item">
              <summary>
                <span>{item.question}</span>
                <span className="faq-item__icon">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <div className="faq-item__body">
                {item.answer.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                <ul className="faq-item__tags">
                  {item.tags.map((tag) => (
                    <li key={tag} className="tag">
                      {copy.tagLabels[tag]}
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
