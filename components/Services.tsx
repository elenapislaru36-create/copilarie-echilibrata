import type { SectionCopy, ServiceItem } from "@/content/types";
import { Icon } from "./Icon";
import { SectionHeading } from "./SectionHeading";

export function Services({ copy, services }: { copy: SectionCopy & { cta: string }; services: ServiceItem[] }) {
  return (
    <section id="servicii" className="section section--paper" aria-labelledby="servicii-title">
      <div className="container">
        <SectionHeading id="servicii-title" copy={copy} center />
        <ul className="services">
          {services.map((service) => (
            <li key={service.title} className="service">
              <span className="principle__icon">
                <Icon name={service.icon} size={24} />
              </span>
              <h3>{service.title}</h3>
              <p className="service__price">{service.price}</p>
              <p>{service.text}</p>
            </li>
          ))}
        </ul>
        <p className="services__cta">
          <a href="#cerere" className="btn btn--primary">
            {copy.cta}
          </a>
        </p>
      </div>
    </section>
  );
}
