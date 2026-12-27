/*
 * Garda agentului „Paznicul site-ului” (PreToolUse, legată în .claude/agents/paznicul-site-ului.md).
 * Agentul are nevoie de Bash pentru o singură comandă; orice altceva e refuzat (cod 2),
 * inclusiv datele pe care garda nu le poate citi.
 */
import { readFileSync } from "node:fs";

const ALLOWED = "node scripts/verifica-site.mjs";

let allowed = false;
try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  allowed = input.tool_name === "Bash" && input.tool_input.command === ALLOWED;
} catch {
  allowed = false;
}

if (!allowed) {
  console.error(`Agentul poate rula doar: ${ALLOWED}`);
  process.exit(2);
}
