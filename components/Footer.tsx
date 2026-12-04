import type { NavLink, Stage, UiCopy } from "@/content/types";
import { BrandMark } from "./BrandMark";

interface FooterProps {
  siteName: string;
  copy: UiCopy["footer"];
  nav: NavLink[];
  stages: Stage[];
}

export function Footer({ siteName, copy, nav, stages }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <a href="#top" className="brand brand--footer">
              <BrandMark />
              <span>{siteName}</span>
            </a>
            <p className="footer__tagline">{copy.tagline}</p>
          </div>

          <nav aria-label={copy.stagesTitle}>
            <h2 className="footer__title">{copy.stagesTitle}</h2>
            <ul className="footer__links">
              {stages.map((stage) => (
                <li key={stage.id}>
                  <a href={`#etapa-${stage.id}`}>
                    {stage.range} · {stage.shortName}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={copy.sectionsTitle}>
            <h2 className="footer__title">{copy.sectionsTitle}</h2>
            <ul className="footer__links">
              {nav.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="footer__bottom">
          <p>
            © {year} {siteName}. {copy.rights}
          </p>
          <p>{copy.note}</p>
        </div>
      </div>
    </footer>
  );
}
