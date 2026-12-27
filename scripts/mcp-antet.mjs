/*
 * Dă antetul de acces pentru serverul MCP „copilarie-crm” (setarea headersHelper din Claude Code).
 * Citește MCP_TOKEN din .env.local, ca tokenul să nu stea în configurația Claude sau în linia de comandă.
 * Îl rulează doar Claude Code; nu îl porniți de mână, afișează tokenul.
 */
import { readFileSync } from "node:fs";

const file = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const token = /^MCP_TOKEN=(\S+)\s*$/m.exec(file)?.[1];
if (!token) {
  console.error("MCP_TOKEN lipsește din .env.local");
  process.exit(1);
}
process.stdout.write(JSON.stringify({ Authorization: `Bearer ${token}` }));
