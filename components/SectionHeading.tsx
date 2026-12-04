import type { SectionCopy } from "@/content/types";

export function SectionHeading({
  id,
  copy,
  center = false,
}: {
  id: string;
  copy: SectionCopy;
  center?: boolean;
}) {
  return (
    <div className={center ? "section-heading section-heading--center" : "section-heading"}>
      <p className="eyebrow">{copy.eyebrow}</p>
      <h2 id={id}>{copy.title}</h2>
      <p className="section-heading__lead">{copy.lead}</p>
    </div>
  );
}
