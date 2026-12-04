import type { IconName } from "@/components/Icon";

/*
 * Tipurile conținutului. Fiecare limbă (content/ro, mai târziu content/en)
 * exportă un obiect `Dictionary` complet. Componentele nu conțin text fix:
 * primesc totul prin props din dicționar.
 * Structura este gândită și ca viitoare schemă de tabele în Supabase.
 */

export const STAGE_IDS = ["3-5", "5-7", "7-11", "11-15"] as const;
export type StageId = (typeof STAGE_IDS)[number];

export function isStageId(value: string): value is StageId {
  return (STAGE_IDS as readonly string[]).includes(value);
}

export const CATEGORY_IDS = ["education", "nutrition", "reading", "screens"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export type FaqTag = CategoryId | "sleep";

export interface ContentGroup {
  title: string;
  items: string[];
}

export interface Nutrient {
  name: string;
  why: string;
  sources: string;
}

export interface Recipe {
  title: string;
  description: string;
  /** Ex.: „25 de minute” */
  time: string;
  /** Ex.: „12 brioșe” */
  yield: string;
  ingredients: string[];
  steps: string[];
  note?: string;
}

export interface NutritionDetails {
  nutrients: Nutrient[];
  limit: string[];
  recipes: Recipe[];
}

export interface Book {
  title: string;
  author: string;
  note: string;
}

export interface BookShelf {
  title: string;
  books: Book[];
}

export interface ScreenGuide {
  label: string;
  value: string;
}

export interface CategoryContent {
  intro: string;
  groups: ContentGroup[];
  tip: string;
  /** Reperele pe care se sprijină categoria (afișate discret, cu link spre „Surse”). */
  basedOn?: string;
  /** Doar la „nutrition”: nutrienți-cheie, de limitat, rețete. */
  nutrition?: NutritionDetails;
  /** Doar la „reading”: recomandări concrete de cărți. */
  books?: BookShelf[];
  /** Doar la „screens”: repere de timp (divertisment vs. școală etc.). */
  screenTime?: ScreenGuide[];
}

export interface GlanceItem {
  icon: IconName;
  label: string;
  value: string;
}

export interface ChecklistGroup {
  icon: IconName;
  moment: string;
  items: string[];
}

export interface Stage {
  id: StageId;
  range: string;
  name: string;
  shortName: string;
  tagline: string;
  summary: string;
  focus: string[];
  glance: GlanceItem[];
  categories: Record<CategoryId, CategoryContent>;
  checklist: ChecklistGroup[];
}

export interface CategoryMeta {
  id: CategoryId;
  icon: IconName;
  label: string;
  pillarTitle: string;
  description: string;
  topics: string[];
}

export interface Principle {
  icon: IconName;
  title: string;
  text: string;
}

export interface FaqItem {
  question: string;
  answer: string[];
  tags: FaqTag[];
}

export interface SourceLink {
  label: string;
  url: string;
}

export interface SourceItem {
  org: string;
  /** Prescurtarea afișată în insignă: OMS, AAP… */
  short: string;
  title: string;
  points: string[];
  links: SourceLink[];
}

export interface SectionCopy {
  eyebrow: string;
  title: string;
  lead: string;
}

export interface NavLink {
  href: string;
  label: string;
}

export interface UiCopy {
  skipLink: string;
  menuOpen: string;
  menuClose: string;
  navLabel: string;
  nav: NavLink[];
  hero: {
    eyebrow: string;
    titleStart: string;
    titleEmphasis: string;
    titleEnd: string;
    lead: string;
    primaryCta: string;
    secondaryCta: string;
    facts: string[];
    artLabel: string;
  };
  ageSelector: SectionCopy & { cta: string };
  pillars: SectionCopy & { cta: string };
  principles: SectionCopy;
  explorer: SectionCopy & {
    tabsLabel: string;
    filterLabel: string;
    filterGroupLabel: string;
    all: string;
    tipLabel: string;
    basedOnLabel: string;
    sourcesLink: string;
    nutrientsTitle: string;
    nutrientSourcesLabel: string;
    limitTitle: string;
    recipesTitle: string;
    recipesLead: string;
    ingredientsTitle: string;
    stepsTitle: string;
    booksTitle: string;
    booksLead: string;
    /** Șablon: {count} se înlocuiește. */
    booksCount: string;
    booksNote: string;
    screenTimeTitle: string;
  };
  sources: SectionCopy & {
    linksLabel: string;
    note: string;
  };
  checklist: SectionCopy & {
    tabsLabel: string;
    /** Șablon: {done} și {total} se înlocuiesc. */
    progress: string;
    progressLabel: string;
    reset: string;
    messages: {
      empty: string;
      started: string;
      half: string;
      complete: string;
    };
    note: string;
  };
  faq: SectionCopy & {
    filterGroupLabel: string;
    all: string;
    tagLabels: Record<FaqTag, string>;
  };
  disclaimer: {
    title: string;
    text: string;
  };
  footer: {
    tagline: string;
    stagesTitle: string;
    sectionsTitle: string;
    note: string;
    rights: string;
  };
}

export interface Dictionary {
  locale: string;
  meta: {
    siteName: string;
    title: string;
    description: string;
  };
  ui: UiCopy;
  stages: Stage[];
  categories: CategoryMeta[];
  principles: Principle[];
  faq: FaqItem[];
  sources: SourceItem[];
}
