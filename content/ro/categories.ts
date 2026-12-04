import type { CategoryMeta } from "@/content/types";

export const categories: CategoryMeta[] = [
  {
    id: "education",
    icon: "sprout",
    label: "Educație",
    pillarTitle: "Educație",
    description:
      "Dezvoltare cognitivă, emoțională și socială prin joc, conversație și curiozitate. Abilități-cheie, moduri de învățare și activități potrivite fiecărei vârste.",
    topics: ["Cognitiv", "Emoțional", "Social", "Autonomie"],
  },
  {
    id: "nutrition",
    icon: "apple",
    label: "Alimentație",
    pillarTitle: "Alimentație",
    description:
      "Mese regulate, gusturi variate și o relație liniștită cu mâncarea. Principii, idei de mese și gustări, fără presiune și fără etichete.",
    topics: ["Mese regulate", "Gusturi variate", "Hidratare", "Fără presiune"],
  },
  {
    id: "reading",
    icon: "book",
    label: "Lectură și cărți",
    pillarTitle: "Lectură și cărți",
    description:
      "Povești, cărți și conversații care hrănesc imaginația. Ce cărți se potrivesc fiecărei etape și cum încurajăm cititul fără presiune.",
    topics: ["Povești", "Lectură dialogată", "Genuri variate", "Curiozitate"],
  },
  {
    id: "screens",
    icon: "screen",
    label: "Ecrane și echilibru",
    pillarTitle: "Timp la ecrane și echilibru zilnic",
    description:
      "Limite clare, conținut de calitate și multe alternative offline. Plus somn, mișcare și joc liber: fundația unei zile echilibrate.",
    topics: ["Limite clare", "Alternative offline", "Somn", "Mișcare"],
  },
];
