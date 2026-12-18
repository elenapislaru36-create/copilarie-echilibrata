/*
 * Escaparea textului pentru modul HTML al Telegram (parse_mode: "HTML").
 * Telegram acceptă exact aceste entități numite: &lt; &gt; &amp; &quot;.
 * Fără importuri: se testează direct cu Node (lib/__tests__/pure.test.ts).
 */

export function escapeHtml(value: string): string {
  // & primul, ca entitățile adăugate mai jos să nu fie escapate a doua oară.
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
