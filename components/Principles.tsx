import type { Principle, SectionCopy } from "@/content/types";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";

export function Principles({ copy, principles }: { copy: SectionCopy; principles: Principle[] }) {
  return (
    <section id="principii" className="section section--sage" aria-labelledby="principii-title">
      <div className="container">
        <SectionHeading id="principii-title" copy={copy} center />
        <ul className="principles">
          {principles.map((principle) => (
            <li key={principle.title} className="principle">
              <span className="principle__icon">
                <Icon name={principle.icon} size={24} />
              </span>
              <h3>{principle.title}</h3>
              <p>{principle.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
