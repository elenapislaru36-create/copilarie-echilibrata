/** Fusul orar al proprietarului site-ului: aceeași oră în Telegram și în panoul admin. */
export const SITE_TIME_ZONE = "Europe/Chisinau";

const dateTimeFormat = new Intl.DateTimeFormat("ro-MD", {
  timeZone: SITE_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Ex.: 07.12.2026, 14:05 */
export function formatDateTime(value: string | Date): string {
  return dateTimeFormat.format(typeof value === "string" ? new Date(value) : value);
}
