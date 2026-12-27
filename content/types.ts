import type { VoiceSection } from "@/lib/voice";
import type { IconName } from "@/components/Icon";
import type { ClientSource, ClientStage } from "@/lib/crm";
import type { QuestionnaireField } from "@/lib/documents";
import type { IssuerField } from "@/lib/invoices";
import type { MiniAppAge, MiniAppImageStyle, MiniAppTopic } from "@/lib/miniapp";
import type { FieldErrorCode, RequestField, RequestStatus } from "@/lib/requests";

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

export interface ServiceItem {
  icon: IconName;
  title: string;
  price: string;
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
  services: SectionCopy & { cta: string };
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
  request: SectionCopy & {
    fields: Record<RequestField, { label: string; placeholder: string; hint: string }>;
    errors: Record<RequestField, Record<FieldErrorCode, string>>;
    errorSummary: string;
    serverErrors: {
      notConfigured: string;
      server: string;
      network: string;
      rateLimited: string;
      rateLimitedGlobal: string;
    };
    submit: string;
    submitting: string;
    privacy: string;
    honeypotLabel: string;
    success: { title: string; text: string; again: string };
    asideTitle: string;
    asidePoints: string[];
  };
  voice: {
    open: string;
    title: string;
    lead: string;
    start: string;
    stop: string;
    close: string;
    status: Record<"connecting" | "listening" | "speaking", string>;
    problems: Record<"microphone" | "browser" | "timeLimit" | "connection", string>;
    privacy: string;
    formLink: string;
    /** Ce răspunde unealta „arata_sectiunea”. Șablon: {section} se înlocuiește. */
    tool: { opened: string; missing: string; sections: Record<VoiceSection, string> };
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

export interface AdminCopy {
  metaTitle: string;
  brandSuffix: string;
  backToSite: string;
  logout: string;
  notConfigured: string;
  login: {
    title: string;
    lead: string;
    email: string;
    password: string;
    submit: string;
    submitting: string;
    invalid: string;
    notAdmin: string;
    tooMany: string;
    unavailable: string;
  };
  password: {
    link: string;
    metaTitle: string;
    title: string;
    lead: string;
    newPassword: string;
    confirm: string;
    hint: string;
    submit: string;
    submitting: string;
    saved: string;
    tooShort: string;
    mismatch: string;
    error: string;
  };
  list: {
    title: string;
    lead: string;
    filterLabel: string;
    all: string;
    /** Șabloane cu {count}, alese după regulile de plural (Intl.PluralRules) */
    count: { one: string; few: string; other: string };
    empty: string;
    emptyFiltered: string;
    columns: { date: string; name: string; phone: string; comment: string; status: string };
    open: string;
    loadError: string;
  };
  statusLabels: Record<RequestStatus, string>;
  detail: {
    back: string;
    title: string;
    receivedAt: string;
    updatedAt: string;
    name: string;
    phone: string;
    comment: string;
    status: string;
    save: string;
    saving: string;
    saved: string;
    saveError: string;
    call: string;
    notFound: string;
  };
  nav: { label: string; crm: string; requests: string; invoices: string };
  invoices: InvoicesCopy;
  crm: CrmCopy;
}

/** Facturile: /admin/facturi și cardul clientului */
export interface InvoicesCopy {
  metaTitle: string;
  title: string;
  lead: string;
  loadError: string;
  services: Record<
    | "title"
    | "lead"
    | "empty"
    | "name"
    | "price"
    | "save"
    | "saving"
    | "addTitle"
    | "add"
    | "deactivate"
    | "activate"
    | "inactive",
    string
  > & { errors: Record<"name" | "price" | "error", string> };
  issuer: Record<"title" | "lead" | "demo" | "save" | "saving" | "saved", string> & {
    fields: Record<IssuerField, string>;
    errors: Record<"incomplete" | "error", string>;
  };
  form: Record<
    | "title"
    | "open"
    | "notReady"
    | "openSettings"
    | "service"
    | "choose"
    | "qty"
    | "addLine"
    | "remove"
    | "days"
    | "total"
    | "submit"
    | "submitting"
    | "cancel",
    string
  > & {
    /** Șablon cu {number} */
    created: string;
    errors: Record<"conflict" | "settings" | "client" | "items" | "service" | "price" | "error", string>;
  };
  list: Record<
    "empty" | "loadError" | "open" | "send" | "sendAgain" | "markPaid" | "working" | "noTelegram",
    string
  > & {
    status: Record<"unpaid" | "paid", string>;
    /** Șablon cu {issued} și {due}; următoarele două, cu {date} */
    dates: string;
    sentAt: string;
    uncertain: string;
    confirm: Record<"paid" | "again", { question: string; yes: string }> & { no: string };
    errors: Record<"refused" | "failed" | "unknown" | "busy" | "confirm" | "no_telegram" | "already_paid" | "error" | "paid", string>;
  };
  /** Textul de lângă PDF în Telegram: șabloane cu {number}, {issuer}, {total}, {due} */
  telegram: { caption: string; captionDemo: string };
}

export interface CrmCopy {
  metaTitle: string;
  stageLabels: Record<ClientStage, string>;
  sourceLabels: Record<ClientSource, string>;
  board: {
    title: string;
    lead: string;
    add: string;
    upload: string;
    /** Șabloane cu {count} */
    total: { one: string; few: string; other: string };
    columnEmpty: string;
    loadError: string;
  };
  move: {
    label: string;
    submit: string;
    submitting: string;
    error: string;
  };
  card: {
    back: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    phone: string;
    noPhone: string;
    source: string;
    message: string;
    request: string;
    telegram: string;
    stage: string;
    stageSaved: string;
    notes: string;
    notesHint: string;
    saveNotes: string;
    savingNotes: string;
    notesSaved: string;
    notesError: string;
    document: string;
    documentOpen: string;
    documentError: string;
    history: string;
    historyCreated: string;
    /** Eticheta mutărilor făcute prin Claude (serverul MCP) și explicația ei */
    historyMcp: string;
    historyMcpHint: string;
    historyEmpty: string;
    notFound: string;
  };
  form: {
    title: string;
    lead: string;
    name: string;
    phone: string;
    phoneHint: string;
    notes: string;
    notesHint: string;
    aiNote: string;
    submit: string;
    submitting: string;
    errorSummary: string;
    saveError: string;
    errors: Record<"name" | "phone", Record<FieldErrorCode, string>>;
  };
  /** Chestionarele de hârtie → client nou (/admin/crm/document) */
  document: {
    title: string;
    lead: string;
    notConfigured: string;
    file: string;
    fileHint: string;
    recognize: string;
    recognizing: string;
    continueManual: string;
    /** Al doilea buton: deschide ecranul de verificare fără să trimită fotografia la AI */
    manualNoAi: string;
    /** Bifa de acord al părintelui, cu textul pentru furnizorul care primește fotografia */
    consent: Record<"gemini" | "claude", string> & { required: string };
    preparing: string;
    fileErrors: Record<"missing" | "type" | "size" | "unreadable", string>;
    notQuestionnaire: string;
    busy: string;
    recognitionError: string;
    reviewTitle: string;
    reviewLead: string;
    reviewLeadManual: string;
    preview: string;
    pdfPreview: string;
    fields: Record<QuestionnaireField, string>;
    phoneHint: string;
    save: string;
    saving: string;
    cancel: string;
    errorSummary: string;
    saveError: string;
    tooLong: string;
    /** Etichetele din rezumatul salvat în „Mesajul clientului” */
    summary: Record<"child" | "age" | "concern" | "heardFrom", string>;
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
  services: ServiceItem[];
  faq: FaqItem[];
  sources: SourceItem[];
  admin: AdminCopy;
  miniApp: MiniAppCopy;
}

/** Textele Telegram Mini App (pagina /tg). */
export interface MiniAppCopy {
  metaTitle: string;
  loading: string;
  /** Pagina deschisă în afara Telegram sau cu date nevalide: nu se arată nimic personal. */
  outside: { title: string; text: string; openBot: string };
  serverError: string;
  greeting: string; // „Bună, {name}!”
  lead: string;
  ageLegend: string;
  topicLegend: string;
  ages: Record<MiniAppAge, string>;
  topics: Record<MiniAppTopic, string>;
  phone: { label: string; hint: string };
  comment: { label: string; placeholder: string };
  submit: string;
  submitting: string;
  privacy: string;
  errors: {
    age: string;
    topic: string;
    phone: string;
    comment: string;
    tooSoon: string;
    dailyLimit: string;
    globalLimit: string;
    server: string;
  };
  success: { title: string; text: string; again: string };
  mine: { title: string; empty: string; stages: Record<ClientStage, string> };
  /** Cum apare cererea în CRM (câmpul „Mesajul clientului”). */
  summary: { age: string; topic: string; comment: string };
  /** Filele de sus: cererea și ilustrațiile. */
  tabs: { request: string; image: string };
  /** Ilustrații generate pentru copil (punctul 6). */
  image: {
    title: string;
    lead: string;
    promptLabel: string;
    promptPlaceholder: string;
    /** Nota de sub câmp: descrierea pleacă la un serviciu extern. */
    promptHint: string;
    styleLegend: string;
    styles: Record<MiniAppImageStyle, string>;
    submit: string;
    generating: string;
    left: string; // „Mai puteți genera {n} din {max} azi.”
    errors: {
      prompt: string;
      blocked: string;
      dailyLimit: string;
      busy: string;
      attempts: string;
      globalLimit: string;
      generation: string;
      server: string;
    };
    resultTitle: string;
    open: string;
    historyTitle: string;
    historyEmpty: string;
  };
}
