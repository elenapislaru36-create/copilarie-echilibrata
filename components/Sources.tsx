import type { SourceItem, UiCopy } from "@/content/types";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";

export function Sources({ copy, items }: { copy: UiCopy["sources"]; items: SourceItem[] }) {
  return (
    <section id="surse" className="section section--paper" aria-labelledby="surse-title">
      <div className="container">
        <SectionHeading id="surse-title" copy={copy} center />

        <div className="sources">
          {items.map((item) => (
            <article key={item.short} className="source">
              <header className="source__head">
                <span className="source__badge">{item.short}</span>
                <div>
                  <p className="source__org">{item.org}</p>
                  <h3>{item.title}</h3>
                </div>
              </header>
              <ul className="source__points">
                {item.points.map((point, index) => (
                  <li key={index}>{point}</li>
                ))}
              </ul>
              {item.links.length > 0 && (
                <div className="source__links">
                  <p>{copy.linksLabel}</p>
                  <ul>
                    {item.links.map((link) => (
                      <li key={link.url}>
                        <a href={link.url} target="_blank" rel="noopener noreferrer">
                          {link.label}
                          <Icon name="arrowRight" size={14} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
        </div>

        <p className="sources__note">
          <Icon name="info" size={18} />
          <span>{copy.note}</span>
        </p>
      </div>
    </section>
  );
}
