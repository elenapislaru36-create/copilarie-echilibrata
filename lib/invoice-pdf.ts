/*
 * PDF-ul facturii: o pagină A4, din copia salvată în tabelul invoices.
 * Doar pe server. Fonturile (Noto Sans, licența OFL) stau în assets/fonts; next.config.ts le pune în pachetul publicat.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import { formatDay, formatLei, invoiceNumber, printableName, type InvoiceRow } from "./invoices.ts";

export type InvoicePdfData = Pick<
  InvoiceRow,
  "number" | "client_name" | "issuer" | "items" | "total_bani" | "issued_on" | "due_on"
>;

const LEFT = 50;
const RIGHT = 545;
const WIDTH = RIGHT - LEFT;
const GREEN = "#3f5f45";
const INK = "#2f2a26";
const SOFT = "#6d645c";
const LINE = "#ddd5cb";

const COLUMNS = {
  index: { x: LEFT, width: 22 },
  name: { x: LEFT + 26, width: 224 },
  qty: { x: 305, width: 40 },
  price: { x: 350, width: 92 },
  total: { x: 447, width: 98 },
} as const;

let fonts: Promise<[Buffer, Buffer]> | null = null;
function loadFonts() {
  const file = (name: string) => readFile(path.join(process.cwd(), "assets", "fonts", name));
  fonts ??= Promise.all([file("NotoSans-Regular.ttf"), file("NotoSans-Bold.ttf")]).catch((error: unknown) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

/** Mărimea datelor emitentului și a pozițiilor: scade doar când textele lungi nu încap pe o pagină. */
const SCALES = [1, 0.85, 0.7, 0.6];

export async function renderInvoicePdf(invoice: InvoicePdfData): Promise<Buffer> {
  for (const scale of SCALES) {
    const { pdf, pages } = await draw(invoice, scale);
    if (pages === 1) return pdf;
  }
  throw new Error("factura nu încape pe o pagină");
}

async function draw(invoice: InvoicePdfData, scale: number): Promise<{ pdf: Buffer; pages: number }> {
  const [regular, bold] = await loadFonts();
  const number = invoiceNumber(invoice.number);
  const doc = new PDFDocument({
    size: "A4",
    margin: LEFT,
    // Fontul se dă de la început: altfel pdfkit caută Helvetica pe disc, iar ea nu are ă, ș, ț.
    font: regular as unknown as string,
    info: { Title: `Factura ${number}`, Author: invoice.issuer.name },
  });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  let pages = 1;
  doc.on("pageAdded", () => {
    pages += 1;
  });
  doc.registerFont("regular", regular);
  doc.registerFont("bold", bold);

  const text = (
    value: string,
    x: number,
    y: number,
    options: { size?: number; bold?: boolean; color?: string; width?: number; align?: "left" | "right" | "center" } = {},
  ): number => {
    const { size = 10, color = INK, width = WIDTH, align = "left" } = options;
    doc.font(options.bold ? "bold" : "regular").fontSize(size).fillColor(color);
    doc.text(value, x, y, { width, align });
    return doc.y;
  };
  const line = (y: number, color = LINE) => doc.moveTo(LEFT, y).lineTo(RIGHT, y).lineWidth(1).strokeColor(color).stroke();

  // Antetul
  text(`FACTURĂ ${number}`, LEFT, 48, { size: 22, bold: true, color: GREEN });
  text("Cont de plată. Nu este factură fiscală.", LEFT, 80, { size: 9, color: SOFT });
  text(`Data emiterii: ${formatDay(invoice.issued_on)}`, 345, 52, { width: 200, align: "right" });
  text(`Termen de plată: ${formatDay(invoice.due_on)}`, 345, 68, { width: 200, align: "right", bold: true });

  let y = 104;
  if (invoice.issuer.is_demo) {
    doc.rect(LEFT, y, WIDTH, 26).fill("#fbeedb");
    text("MODEL DEMONSTRATIV – nu se achită", LEFT, y + 6, { bold: true, align: "center", color: "#8a5a12" });
    y += 40;
  }

  // Emitentul și clientul, pe două coloane
  const half = 235;
  const second = RIGHT - half;
  text("EMITENT", LEFT, y, { size: 8, color: SOFT, bold: true, width: half });
  text("CLIENT", second, y, { size: 8, color: SOFT, bold: true, width: half });
  const clientEnd = text(printableName(invoice.client_name), second, y + 14, { size: 11 * scale, bold: true, width: half });
  let left = text(invoice.issuer.name, LEFT, y + 14, { size: 11 * scale, bold: true, width: half });
  for (const row of [
    `IDNO: ${invoice.issuer.idno}`,
    invoice.issuer.address,
    `Banca: ${invoice.issuer.bank}`,
    `IBAN: ${invoice.issuer.iban}`,
  ]) {
    left = text(row, LEFT, left + 2 * scale, { size: 9 * scale, width: half });
  }
  y = Math.max(left, clientEnd) + 22;

  // Pozițiile
  const cells = (
    row: { index: string; name: string; qty: string; price: string; total: string },
    top: number,
    options: { size: number; bold?: boolean; color?: string },
  ) => {
    text(row.index, COLUMNS.index.x, top, { ...options, width: COLUMNS.index.width });
    const end = text(row.name, COLUMNS.name.x, top, { ...options, width: COLUMNS.name.width });
    text(row.qty, COLUMNS.qty.x, top, { ...options, width: COLUMNS.qty.width, align: "right" });
    text(row.price, COLUMNS.price.x, top, { ...options, width: COLUMNS.price.width, align: "right" });
    text(row.total, COLUMNS.total.x, top, { ...options, width: COLUMNS.total.width, align: "right" });
    return end;
  };
  y = cells({ index: "Nr.", name: "Serviciul", qty: "Cant.", price: "Preț", total: "Suma" }, y, {
    size: 8,
    bold: true,
    color: SOFT,
  });
  line(y + 4, GREEN);
  y += 10;
  invoice.items.forEach((item, index) => {
    y = cells(
      {
        index: String(index + 1),
        name: item.name,
        qty: String(item.qty),
        price: formatLei(item.price_bani),
        total: formatLei(item.total_bani),
      },
      y,
      { size: 9 * scale },
    );
    line(y + 4 * scale);
    y += 10 * scale;
  });

  // Totalul
  text(`Total de plată: ${formatLei(invoice.total_bani)}`, LEFT, y + 8, { size: 14, bold: true, align: "right", color: GREEN });
  text(`La plată indicați numărul facturii: ${number}`, LEFT, y + 36, { size: 9, color: SOFT });

  doc.end();
  return { pdf: await done, pages };
}
