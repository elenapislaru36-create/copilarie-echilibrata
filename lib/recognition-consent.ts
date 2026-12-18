/*
 * Acordul părintelui pentru recunoașterea automată a chestionarului.
 * Fără importuri, ca testele să-l poată încărca direct cu Node.
 *
 * Bifa din formular trimite numele furnizorului pentru care s-a dat acordul
 * („gemini” sau „claude”). Serverul îl compară cu furnizorul care ar primi
 * fotografia acum: dacă diferă (sau lipsește), fotografia nu pleacă nicăieri.
 */

export type RecognitionProvider = "gemini" | "claude";

export const RECOGNITION_CONSENT_FIELD = "consent";

export function hasRecognitionConsent(value: unknown, provider: RecognitionProvider | null): boolean {
  return typeof value === "string" && provider !== null && value === provider;
}
