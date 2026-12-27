import type { Dictionary } from "@/content/types";
import { categories } from "./categories";
import { faq } from "./faq";
import { miniApp } from "./miniapp";
import { admin } from "./admin";
import { principles } from "./principles";
import { services } from "./services";
import { sources } from "./sources";
import { stages } from "./stages";
import { ui } from "./ui";

export const ro: Dictionary = {
  locale: "ro",
  meta: {
    siteName: "Copilărie echilibrată",
    title: "Copilărie echilibrată: repere pentru dezvoltarea copiilor de 3–15 ani",
    description:
      "Repere practice și calde pentru părinți și educatori despre educație, alimentație, lectură, timpul la ecrane, somn și joc, organizate pe etape de vârstă, de la grădiniță la gimnaziu.",
  },
  ui,
  stages,
  categories,
  principles,
  services,
  faq,
  sources,
  admin,
  miniApp,
};
