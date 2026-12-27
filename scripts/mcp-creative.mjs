/*
 * Serverul MCP „copilarie-creative”: prin el Claude Code face imagini de reclamă pentru site.
 * Rulează doar pe calculatorul propriu, pornit de Claude Code; nu are adresă publică și nici chei.
 *   claude mcp add copilarie-creative -- node <proiect>/scripts/mcp-creative.mjs
 * Are nevoie de Node 22.18 sau mai nou (încarcă direct un fișier .ts).
 * Pe stdout merge doar protocolul MCP; mesajele pentru om se scriu pe stderr.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import sharp from "sharp";
import { z } from "zod";
import { isPromptAllowed } from "../lib/prompt-filter.ts";
import {
  checkImage,
  escapeMarkup,
  fitsBudget,
  FORMATS,
  isValidName,
  layout,
  MAX_BYTES,
  retryDelay,
  TOTAL_SECONDS,
} from "./creative/reguli.mjs";

const OUTPUT = new URL("../creative/", import.meta.url);
const SOURCES = new URL("surse/", OUTPUT);
const FONT = fileURLToPath(new URL("../assets/fonts/NotoSans-Bold.ttf", import.meta.url));
const LOGO = new URL("../app/icon.svg", import.meta.url);

const ENDPOINT = "https://image.pollinations.ai/prompt/";
const STYLE = "children's book watercolor illustration, warm gentle colors, cream background, wholesome, no text";
const BRAND = "Copilărie echilibrată";
const SITE = "copilarie-echilibrata.vercel.app";
/** Culorile din app/globals.css. */
const COLORS = { paper: "#fffdf9", ink: "#3b342e", soft: "#5f564d", sage: "#4a6847" };

/** O eroare al cărei mesaj îl poate citi utilizatorul. */
class UserError extends Error {}

const reply = (text, image) => ({
  content: [
    { type: "text", text },
    ...(image ? [{ type: "image", data: image.toString("base64"), mimeType: "image/jpeg" }] : []),
  ],
});

/** Rulează unealta; erorile ajung la Claude ca text, nu opresc serverul. */
async function run(action) {
  try {
    return await action();
  } catch (error) {
    if (!(error instanceof UserError)) console.error("[creative]", error);
    const text = error instanceof UserError ? error.message : "Ceva nu a mers. Detaliile sunt în jurnalul serverului MCP.";
    return { ...reply(text), isError: true };
  }
}

function requireName(value, field) {
  if (!isValidName(value)) {
    throw new UserError(`„${field}”: folosiți doar litere mici fără diacritice, cifre și „-”, cel mult 40 de semne.`);
  }
}

/** Salvează un fișier nou; pe cel existent nu îl înlocuiește. */
async function saveNew(folder, file, bytes) {
  await mkdir(folder, { recursive: true });
  const target = new URL(file, folder);
  try {
    await writeFile(target, bytes, { flag: "wx" });
  } catch (error) {
    if (error.code === "EEXIST") throw new UserError(`„${file}” există deja. Alegeți alt nume.`);
    throw error;
  }
  return fileURLToPath(target);
}

async function readIfExists(url) {
  try {
    return await readFile(url);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

/** Cere ilustrația; când serviciul e ocupat, așteaptă cât cere el, dar cel mult TOTAL_SECONDS. */
async function requestIllustration(prompt, seed, size) {
  const params = new URLSearchParams({ ...size, seed: String(seed), nologo: "true", safe: "true", private: "true" });
  const url = `${ENDPOINT}${encodeURIComponent(prompt)}?${params}`;
  const start = performance.now();
  const elapsed = () => (performance.now() - start) / 1000;

  for (;;) {
    let response;
    let bytes;
    try {
      const remaining = Math.max(1, Math.ceil(TOTAL_SECONDS - elapsed()));
      response = await fetch(url, { signal: AbortSignal.timeout(remaining * 1000) });
      if (response.ok && Number(response.headers.get("content-length") ?? 0) <= MAX_BYTES) {
        bytes = Buffer.from(await response.arrayBuffer());
      } else {
        await response.body?.cancel();
      }
    } catch (error) {
      console.error("[creative] Pollinations:", error.name);
      throw new UserError("Generatorul nu a răspuns la timp. Încercați din nou.");
    }

    const wait = retryDelay(response.status, response.headers.get("retry-after"));
    if (wait !== null) {
      if (!fitsBudget(wait, elapsed())) throw new UserError(`Generatorul e ocupat. Încercați peste ${wait} de secunde.`);
      console.error("[creative] Generatorul e ocupat, aștept", wait, "s");
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      continue;
    }
    if (!bytes || !checkImage(response.headers.get("content-type"), bytes.length)) {
      throw new UserError(`Generatorul nu a trimis o imagine bună (cod ${response.status}).`);
    }
    return bytes;
  }
}

/** Verifică conținutul real al imaginii și o rescrie ca JPEG, fără date ascunse. */
async function toCleanJpeg(bytes) {
  try {
    const { format } = await sharp(bytes).metadata();
    if (!["jpeg", "png", "webp"].includes(format)) throw new Error(`format ${format}`);
    return await sharp(bytes).jpeg({ quality: 92 }).toBuffer();
  } catch (error) {
    console.error("[creative] Imagine respinsă:", error.message);
    throw new UserError("Generatorul a trimis un fișier care nu e o imagine bună.");
  }
}

/** Desenează un text pe mai multe rânduri și îi întoarce mărimea reală. */
async function drawText(text, { size, color, width }) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${color}">${escapeMarkup(text)}</span>`,
      font: `Noto Sans Bold ${size}`,
      fontfile: FONT,
      width,
      dpi: 72,
      rgba: true,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

async function compose(illustration, title, text, format) {
  const box = layout(format);
  const width = box.width - 2 * box.padding;
  const badgeHeight = Math.round(box.brand * 2);

  const [image, titleImage, textImage, brandImage, siteImage, logo] = await Promise.all([
    sharp(illustration).resize(box.width, box.imageHeight, { fit: "cover", position: "south" }).toBuffer(),
    drawText(title, { size: box.title, color: COLORS.sage, width }),
    drawText(text, { size: box.text, color: COLORS.soft, width }),
    drawText(BRAND, { size: box.brand, color: COLORS.ink, width }),
    drawText(SITE, { size: Math.round(box.brand * 0.86), color: COLORS.paper, width }),
    sharp(await readFile(LOGO), { density: 300 }).resize(badgeHeight, badgeHeight).png().toBuffer(),
  ]);

  const titleTop = box.imageHeight + box.top;
  const textTop = titleTop + titleImage.height + box.gap;
  const pillTop = box.height - box.top - badgeHeight;
  const footerTop = box.stacked ? pillTop - badgeHeight - 36 : pillTop;
  if (textTop + textImage.height + box.gap > footerTop || Math.max(titleImage.width, textImage.width) > width) {
    throw new UserError("Textul nu încape pe imagine. Scurtați titlul sau textul.");
  }

  const pillWidth = box.stacked ? width : siteImage.width + badgeHeight;
  const pillLeft = box.width - box.padding - pillWidth;
  const pill = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${pillWidth}" height="${badgeHeight}"><rect width="100%" height="100%" rx="${badgeHeight / 2}" fill="${COLORS.sage}"/></svg>`,
  );
  const middle = (top, height) => Math.round(top + (badgeHeight - height) / 2);

  return sharp({ create: { width: box.width, height: box.height, channels: 3, background: COLORS.paper } })
    .composite([
      { input: image, top: 0, left: 0 },
      { input: titleImage.input, top: titleTop, left: box.padding },
      { input: textImage.input, top: textTop, left: box.padding },
      { input: logo, top: footerTop, left: box.padding },
      { input: brandImage.input, top: middle(footerTop, brandImage.height), left: box.padding + badgeHeight + 14 },
      { input: pill, top: pillTop, left: pillLeft },
      { input: siteImage.input, top: middle(pillTop, siteImage.height), left: pillLeft + Math.round((pillWidth - siteImage.width) / 2) },
    ])
    .png()
    .toBuffer();
}

const nameField = z.string().describe("Numele fișierului, fără extensie: litere mici fără diacritice, cifre și „-”.");
const formatField = z.enum(FORMATS).describe("1:1 pentru postare, 9:16 pentru story.");

/** Generatorul gratuit primește o singură cerere odată. */
let generating = false;

function createServer() {
  const server = new McpServer({ name: "copilarie-creative", version: "1.0.0" });

  server.registerTool(
    "genereaza_ilustratie",
    {
      title: "Generează o ilustrație",
      description:
        "Desenează o ilustrație în stil de carte pentru copii și o salvează în creative/surse. Descrierea, în engleză, pleacă la serviciul extern Pollinations: nu scrieți date despre persoane reale. Scenele simple, cu un singur personaj sau cu obiecte, ies cel mai bine. Poate dura până la un minut.",
      inputSchema: z.object({
        nume: nameField,
        descriere: z.string().trim().min(5).max(500).describe("Ce se vede în ilustrație, în engleză, fără text scris pe ea."),
        format: formatField,
        seed: z.number().int().min(0).max(1_000_000).default(1).describe("Alt număr dă altă variantă a aceleiași scene."),
      }),
    },
    ({ nume, descriere, format, seed }) =>
      run(async () => {
        requireName(nume, "nume");
        if (!isPromptAllowed(descriere)) throw new UserError("Descrierea conține cuvinte nepotrivite pentru un site despre copii.");
        const file = `${nume}.jpg`;
        if (await readIfExists(new URL(file, SOURCES))) throw new UserError(`„${file}” există deja. Alegeți alt nume.`);
        if (generating) throw new UserError("Se lucrează deja la o ilustrație. Cereți-o pe următoarea după ce se termină.");

        generating = true;
        try {
          const { width, imageHeight } = layout(format);
          const size = { width: String(width), height: String(imageHeight) };
          const image = await toCleanJpeg(await requestIllustration(`${descriere}. ${STYLE}`, seed, size));
          const path = await saveNew(SOURCES, file, image);
          return reply(`Ilustrația e salvată: ${path}`, image);
        } finally {
          generating = false;
        }
      }),
  );

  server.registerTool(
    "compune_creativ",
    {
      title: "Compune imaginea de reclamă",
      description:
        "Pune sub o ilustrație din creative/surse titlul, textul, numele și adresa site-ului și salvează imaginea finală în creative. Nu trimite nimic pe internet.",
      inputSchema: z.object({
        nume: nameField,
        ilustratie: z.string().describe("Numele ilustrației făcute cu genereaza_ilustratie, fără extensie."),
        titlu: z.string().trim().min(3).max(60),
        text: z.string().trim().min(3).max(90),
        format: formatField,
      }),
    },
    ({ nume, ilustratie, titlu, text, format }) =>
      run(async () => {
        requireName(nume, "nume");
        requireName(ilustratie, "ilustratie");
        const source = await readIfExists(new URL(`${ilustratie}.jpg`, SOURCES));
        if (!source) throw new UserError(`Nu există ilustrația „${ilustratie}”. Faceți-o întâi cu genereaza_ilustratie.`);

        const image = await compose(source, titlu, text, format);
        const path = await saveNew(OUTPUT, `${nume}.png`, image);
        const preview = await sharp(image).resize({ height: 900, withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
        return reply(`Imaginea de reclamă e salvată: ${path}`, preview);
      }),
  );

  return server;
}

serveStdio(createServer);
