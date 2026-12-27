/*
 * Verifică site-ul public: paginile, resursele, linkurile și dacă baza de date e pornită.
 * Îl rulează agentul .claude/agents/paznicul-site-ului.md: node scripts/verifica-site.mjs
 *
 * Doar citește (GET), fără chei, cookie-uri sau argumente. Afișează JSON cu adrese, coduri numerice
 * și tipuri de erori dintr-o listă cunoscută, niciodată texte primite de la alte servere:
 * ce scrie un site străin nu trebuie să ajungă instrucțiune pentru agent.
 */
import { pathToFileURL } from "node:url";

const SITE = "https://copilarie-echilibrata.vercel.app";
const PAGES = [
  { path: "/", name: "Pagina principală", status: 200 },
  { path: "/admin/login", name: "Logarea la admin", status: 200 },
  { path: "/admin", name: "Admin cere logare", status: 307, location: "/admin/login" },
  { path: "/tg", name: "Mini App Telegram", status: 200 },
];
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 5;

const NETWORK_ERRORS = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "CERT_HAS_EXPIRED"]);

/** Codul erorii, doar dacă e cunoscut. Textul erorii nu se folosește. */
export function knownErrorCode(error) {
  if (error?.name === "TimeoutError" || error?.name === "AbortError") return "TIMEOUT";
  const code = error?.cause?.code ?? error?.code;
  if (code === "UND_ERR_CONNECT_TIMEOUT") return "TIMEOUT";
  return NETWORK_ERRORS.has(code) ? code : "ALTA";
}

/** Un link extern: „stricat” doar când serverul spune clar că pagina nu există. */
export function classifyLink({ status }) {
  if (status >= 200 && status < 300) return "ok";
  if (status === 404 || status === 410) return "stricat";
  return "neverificabil";
}

/** O resursă a site-ului nostru: orice cod în afară de 200 e o problemă, dar lipsa răspunsului nu dovedește nimic. */
export function classifyResource({ status }) {
  if (status === undefined) return "neverificabil";
  return status === 200 ? "ok" : "stricat";
}

/**
 * Supabase scoate din DNS adresa unui proiect pus pe pauză (ENOTFOUND). Aceeași eroare apare și fără
 * internet, de aceea contează dacă site-ul răspunde. 401 = serviciul e pornit și cere cheie.
 */
export function classifyDb({ status, errorCode, siteReachable }) {
  if (status === 200 || status === 401) return "pornita";
  if (errorCode && !siteReachable) return "fara-internet";
  if (errorCode === "ENOTFOUND") return "probabil-pauza";
  return "necunoscut";
}

export function extractLinks(html) {
  const internal = new Set();
  const anchors = new Set();
  const external = new Set();
  for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = raw.replaceAll("&amp;", "&");
    if (url.startsWith("#")) anchors.add(url);
    else if (url.startsWith("/") && !url.startsWith("//")) internal.add(url);
    else if (url.startsWith("https://")) external.add(url);
  }
  return { internal: [...internal], anchors: [...anchors], external: [...external] };
}

/** Ancorele fără țintă. #etapa-<id> e deschisă de components/StageProvider.tsx, dacă există fila etape-tab-<id>. */
export function missingAnchors(html) {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  return extractLinks(html).anchors.filter((anchor) => {
    const id = anchor.slice(1);
    return !ids.has(id) && !(id.startsWith("etapa-") && ids.has(`etape-tab-${id.slice("etapa-".length)}`));
  });
}

/** Adresa bazei de date, publică în antetul Content-Security-Policy al site-ului. */
export function dbOriginFromCsp(csp) {
  return (csp ?? "").split(/[\s;]+/).find((part) => /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(part)) ?? null;
}

/** Doar https spre un domeniu public: fără localhost, rețeaua de acasă sau adrese IP. */
export function isSafeExternalUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password) return false;
  const host = url.hostname.replace(/\.$/, "");
  if (host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return false;
  // Ultima parte trebuie să înceapă cu o literă: exclude IPv4 (URL normalizează și formele numerice) și IPv6.
  return /\.[a-z][a-z0-9-]*$/.test(host);
}

async function get(url, { signal = AbortSignal.timeout(TIMEOUT_MS), readBody = false } = {}) {
  try {
    const response = await fetch(url, { redirect: "manual", signal });
    const body = readBody ? await response.text() : "";
    if (!readBody) await response.body?.cancel();
    return { status: response.status, headers: response.headers, body };
  } catch (error) {
    return { errorCode: knownErrorCode(error) };
  }
}

async function checkExternal(link) {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = link;
  for (let step = 0; step <= MAX_REDIRECTS; step++) {
    if (!isSafeExternalUrl(url)) return { url: link, result: "neverificabil", errorCode: "REDIRECTIONARE" };
    const { status, headers, errorCode } = await get(url, { signal });
    const location = status >= 300 && status < 400 ? headers.get("location") : null;
    if (!location) return { url: link, result: classifyLink({ status }), status, errorCode };
    if (!URL.canParse(location, url)) break;
    url = new URL(location, url).href;
  }
  return { url: link, result: "neverificabil", errorCode: "REDIRECTIONARE" };
}

async function main() {
  const responses = await Promise.all(PAGES.map((page) => get(SITE + page.path, { readBody: page.path === "/" })));
  const pages = PAGES.map((page, index) => {
    const { status, headers, errorCode } = responses[index];
    const target = headers?.get("location");
    const locationOk = !page.location || (target && new URL(target, SITE).href === SITE + page.location);
    return { pagina: page.name, cale: page.path, ok: status === page.status && Boolean(locationOk), status, errorCode };
  });

  const home = responses[0];
  const homeOk = home.status === 200;
  const html = homeOk ? home.body : "";
  const links = extractLinks(html);
  const dbOrigin = dbOriginFromCsp(home.headers?.get("content-security-policy"));

  const [resources, external, db] = await Promise.all([
    Promise.all(
      links.internal.map(async (path) => {
        const { status, errorCode } = await get(SITE + path);
        return { cale: path, result: classifyResource({ status }), status, errorCode };
      }),
    ),
    Promise.all(links.external.map(checkExternal)),
    dbOrigin ? get(`${dbOrigin}/auth/v1/health`) : null,
  ]);

  const siteReachable = responses.some((response) => response.status !== undefined);
  let database = "adresa-negasita";
  if (db) database = classifyDb({ status: db.status, errorCode: db.errorCode, siteReachable });
  else if (!siteReachable) database = "fara-internet";

  console.log(
    JSON.stringify(
      {
        site: SITE,
        verificatLa: new Date().toLocaleString("ro-MD", { timeZone: "Europe/Chisinau" }),
        pagini: pages,
        bazaDeDate: { stare: database, status: db?.status, errorCode: db?.errorCode },
        // Fără pagina principală nu avem ce linkuri verifica: null, nu „0 stricate”.
        resurse: homeOk
          ? {
              total: resources.length,
              functioneaza: resources.filter((resource) => resource.result === "ok").length,
              stricate: resources.filter((resource) => resource.result === "stricat"),
              neverificabile: resources.filter((resource) => resource.result === "neverificabil"),
            }
          : null,
        ancoreFaraTinta: homeOk ? missingAnchors(html) : null,
        linkuriExterne: homeOk
          ? {
              total: external.length,
              functioneaza: external.filter((link) => link.result === "ok").length,
              stricate: external.filter((link) => link.result === "stricat"),
              neverificabile: external.filter((link) => link.result === "neverificabil"),
            }
          : null,
      },
      null,
      2,
    ),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
