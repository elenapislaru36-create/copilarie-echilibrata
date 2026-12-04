import type { UiCopy } from "@/content/types";
import { HeroArt } from "./HeroArt";
import { Icon } from "./Icon";

export function Hero({ copy }: { copy: UiCopy["hero"] }) {
  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__text">
          <p className="eyebrow">
            <Icon name="sparkle" size={18} />
            {copy.eyebrow}
          </p>
          <h1 id="hero-title">
            {copy.titleStart}
            <em>{copy.titleEmphasis}</em>
            {copy.titleEnd}
          </h1>
          <p className="hero__lead">{copy.lead}</p>
          <div className="hero__actions">
            <a href="#varsta" className="btn btn--primary">
              {copy.primaryCta}
              <Icon name="arrowRight" size={20} />
            </a>
            <a href="#rutina" className="btn btn--ghost">
              {copy.secondaryCta}
            </a>
          </div>
          <ul className="hero__facts">
            {copy.facts.map((fact) => (
              <li key={fact}>
                <Icon name="check" size={18} />
                {fact}
              </li>
            ))}
          </ul>
        </div>
        <div className="hero__art">
          <HeroArt label={copy.artLabel} />
        </div>
      </div>
    </section>
  );
}
