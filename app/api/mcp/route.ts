import { createMcpHandler } from "@modelcontextprotocol/server";
import { describeError } from "@/lib/log";
import { isMcpAuthorized } from "@/lib/mcp-auth";
import { createCrmMcpServer } from "@/lib/mcp-server";

/*
 * Serverul MCP: prin el Claude citește cererile din CRM și mută clienți pe altă etapă.
 * Accesul: antetul „Authorization: Bearer <MCP_TOKEN>”. Fără MCP_TOKEN pe server, adresa refuză pe toată lumea.
 */

const MAX_BODY_BYTES = 64 * 1024;

const handler = createMcpHandler(() => createCrmMcpServer());

const refuse = (error: string, status: number, headers: Record<string, string> = {}) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store", ...headers } });

const unauthorized = () => refuse("unauthorized", 401, { "WWW-Authenticate": "Bearer" });

const isAuthorized = (request: Request) =>
  isMcpAuthorized(request.headers.get("authorization"), process.env.MCP_TOKEN);

/** Citește corpul cel mult până la limită; null dacă e mai mare. */
async function readBody(request: Request): Promise<string | null> {
  if (!request.body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function POST(request: Request) {
  // Tokenul se verifică înaintea oricărui alt lucru: fără el nu citim corpul și nu atingem baza.
  if (!isAuthorized(request)) return unauthorized();

  try {
    const body = await readBody(request);
    if (body === null) return refuse("too_large", 413);

    const response = await handler.fetch(
      new Request(request.url, { method: "POST", headers: request.headers, body }),
    );
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, { status: response.status, headers });
  } catch (error) {
    console.error("[mcp] Eroare neașteptată:", describeError(error));
    return refuse("server", 500);
  }
}

/** Serverul nu ține sesiuni și nu trimite nimic din proprie inițiativă: rămâne doar POST. */
function notAllowed(request: Request) {
  return isAuthorized(request) ? refuse("method_not_allowed", 405, { Allow: "POST" }) : unauthorized();
}

export { notAllowed as GET, notAllowed as DELETE };
