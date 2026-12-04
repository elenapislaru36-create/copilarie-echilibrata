import type { Dictionary } from "@/content/types";
import { ro } from "@/content/ro";

/*
 * Iterația 1: doar română. Pentru engleză (iterația următoare):
 *   1. creați content/en/ cu aceeași structură (tipul Dictionary verifică totul);
 *   2. adăugați "en" în `locales` și în `dictionaries`;
 *   3. mutați pagina în app/[locale]/ și generați rutele /ro și /en.
 */
export const locales = ["ro"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ro";

const dictionaries: Record<Locale, Dictionary> = { ro };

export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return dictionaries[locale];
}
