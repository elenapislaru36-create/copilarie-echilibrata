import type { UiCopy } from "@/content/types";
import { Icon } from "./Icon";

export function Disclaimer({ copy }: { copy: UiCopy["disclaimer"] }) {
  return (
    <aside className="disclaimer" aria-label={copy.title}>
      <div className="container">
        <div className="disclaimer__box">
          <Icon name="info" size={22} />
          <p>
            <strong>{copy.title}.</strong> {copy.text}
          </p>
        </div>
      </div>
    </aside>
  );
}
