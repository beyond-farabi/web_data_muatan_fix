import "server-only";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { formatPlainDate, formatRupiah } from "./format";
import { formatPhone } from "./phone";
import { paidOf, remainingOf, totalOf, type ShipmentDTO } from "./shipments";
import { terbilangRupiah } from "./terbilang";

// Tiga dokumen dari satu catatan pengiriman:
//   nota        tagihan untuk pemilik barang (dengan harga)
//   kwitansi    bukti uang sudah diterima (dengan harga)
//   surat-jalan pegangan sopir dan penerima (TANPA harga sama sekali)
//
// PDF dibuat di server dengan pdf-lib: setiap teks diletakkan di koordinat x, y.
// Titik (0, 0) ada di POJOK KIRI BAWAH halaman, bukan kiri atas seperti di layar.

export const DOCUMENT_KINDS = ["nota", "kwitansi", "surat-jalan"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export type Issuer = { name: string; phone: string | null; address: string | null };

const A5: [number, number] = [419.53, 595.28];
const MARGIN = 34;
const INK = rgb(0.12, 0.15, 0.19);
const MUTED = rgb(0.4, 0.44, 0.48);
const RULE = rgb(0.8, 0.82, 0.84);

const TITLES: Record<DocumentKind, string> = {
  nota: "NOTA TAGIHAN",
  kwitansi: "KWITANSI",
  "surat-jalan": "SURAT JALAN",
};

const PREFIX: Record<DocumentKind, string> = { nota: "NT", kwitansi: "KW", "surat-jalan": "SJ" };

// Nomor dokumen: jenis + tanggal kirim + 5 karakter terakhir id. Stabil: dokumen yang
// sama selalu bernomor sama, walaupun dicetak ulang.
export function documentNumber(kind: DocumentKind, s: Pick<ShipmentDTO, "id" | "shipmentDate">) {
  const date = s.shipmentDate.slice(0, 10).replaceAll("-", "");
  return `${PREFIX[kind]}-${date}-${s.id.slice(-5).toUpperCase()}`;
}

export function documentFilename(kind: DocumentKind, s: Pick<ShipmentDTO, "id" | "shipmentDate">) {
  return `${documentNumber(kind, s)}.pdf`;
}

// Font standar PDF (Helvetica) hanya mengenal huruf Latin. Emoji atau aksara lain
// dari isian pengguna akan membuat pdf-lib berhenti dengan error, jadi diganti "?".
const CP1252_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
export function pdfSafe(text: string): string {
  return Array.from(text.replace(/\s+/g, " "))
    .map((ch) => {
      const code = ch.codePointAt(0)!;
      const latin1 = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff);
      return latin1 || CP1252_EXTRA.has(ch) ? ch : "?";
    })
    .join("");
}

class Writer {
  y: number;
  constructor(
    readonly page: PDFPage,
    readonly regular: PDFFont,
    readonly bold: PDFFont,
  ) {
    this.y = page.getHeight() - MARGIN;
  }

  get width() {
    return this.page.getWidth() - MARGIN * 2;
  }

  text(value: string, x: number, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; align?: "left" | "right" } = {}) {
    const size = opts.size ?? 9.5;
    const font = opts.bold ? this.bold : this.regular;
    const safe = pdfSafe(value);
    const drawX = opts.align === "right" ? x - font.widthOfTextAtSize(safe, size) : x;
    this.page.drawText(safe, { x: drawX, y: this.y, size, font, color: opts.color ?? INK });
  }

  // Memecah teks panjang jadi beberapa baris selebar `width`, lalu turun ke bawah.
  paragraph(value: string, x: number, width: number, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb> } = {}) {
    const size = opts.size ?? 9.5;
    const font = opts.bold ? this.bold : this.regular;
    const words = pdfSafe(value).split(" ");
    let line = "";
    const lines: string[] = [];
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    lines.forEach((l, i) => {
      if (i > 0) this.down(size + 3);
      this.text(l, x, opts);
    });
  }

  rule(gap = 10) {
    this.down(gap);
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: MARGIN + this.width, y: this.y },
      thickness: 0.6,
      color: RULE,
    });
    this.down(gap + 4);
  }

  down(amount: number) {
    this.y -= amount;
  }
}

function header(w: Writer, kind: DocumentKind, s: ShipmentDTO, issuer: Issuer) {
  const right = MARGIN + w.width;
  w.text(issuer.name, MARGIN, { size: 14, bold: true });
  w.text(TITLES[kind], right, { size: 11, bold: true, align: "right" });
  w.down(15);
  const contact = [issuer.address, issuer.phone ? formatPhone(issuer.phone) : null].filter(Boolean).join("  |  ");
  if (contact) w.paragraph(contact, MARGIN, w.width * 0.6, { size: 8.5, color: MUTED });
  w.text(`No. ${documentNumber(kind, s)}`, right, { size: 8.5, color: MUTED, align: "right" });
  w.rule(12);
}

function field(w: Writer, label: string, value: string, x = MARGIN, labelWidth = 88) {
  w.text(label, x, { color: MUTED });
  w.paragraph(value, x + labelWidth, w.width - labelWidth - (x - MARGIN));
  w.down(15);
}

function amountRow(w: Writer, label: string, value: string, bold = false) {
  const right = MARGIN + w.width;
  w.text(label, right - 150, { bold, size: bold ? 10.5 : 9.5 });
  w.text(value, right, { bold, size: bold ? 10.5 : 9.5, align: "right" });
  w.down(bold ? 17 : 15);
}

function signatures(w: Writer, roles: string[], names: Record<string, string>) {
  w.down(26);
  const col = w.width / roles.length;
  roles.forEach((role, i) => w.text(role, MARGIN + col * i + 4, { color: MUTED }));
  w.down(52);
  roles.forEach((role, i) => {
    const name = names[role] ?? "";
    w.text(name ? `( ${name} )` : "( ..................... )", MARGIN + col * i + 4, { size: 8.5 });
  });
}

export async function renderDocument(kind: DocumentKind, s: ShipmentDTO, issuer: Issuer) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${TITLES[kind]} ${documentNumber(kind, s)}`);
  pdf.setAuthor(pdfSafe(issuer.name));
  pdf.setProducer("Papan Muatan");

  const page = pdf.addPage(A5);
  const w = new Writer(
    page,
    await pdf.embedFont(StandardFonts.Helvetica),
    await pdf.embedFont(StandardFonts.HelveticaBold),
  );
  const right = MARGIN + w.width;

  header(w, kind, s, issuer);

  if (kind === "surat-jalan") {
    field(w, "Kepada", s.ownerPhone ? `${s.owner} (${formatPhone(s.ownerPhone)})` : s.owner);
    field(w, "Keterangan", s.title);
    field(w, "Tanggal kirim", formatPlainDate(s.shipmentDate));
    field(w, "Sopir", s.driver);
    w.rule(6);

    w.text("No", MARGIN, { bold: true });
    w.text("Nama barang", MARGIN + 30, { bold: true });
    w.text("Jumlah", right, { bold: true, align: "right" });
    w.down(16);
    w.text("1", MARGIN);
    w.paragraph(s.itemName, MARGIN + 30, w.width - 130);
    w.text(s.quantity.toLocaleString("id-ID"), right, { align: "right" });
    w.rule(10);

    w.paragraph(
      "Barang di atas sudah diterima dalam keadaan baik dan jumlah sesuai.",
      MARGIN,
      w.width,
      { size: 8.5, color: MUTED },
    );
    signatures(w, ["Pengirim", "Sopir", "Penerima"], { Pengirim: issuer.name, Sopir: s.driver });
  }

  if (kind === "nota") {
    field(w, "Kepada", s.ownerPhone ? `${s.owner} (${formatPhone(s.ownerPhone)})` : s.owner);
    field(w, "Keterangan", s.title);
    field(w, "Tanggal kirim", formatPlainDate(s.shipmentDate));
    field(w, "Sopir", s.driver);
    w.rule(6);

    w.text("Barang", MARGIN, { bold: true });
    w.text("Jumlah", MARGIN + 170, { bold: true, align: "right" });
    w.text("Harga satuan", MARGIN + 265, { bold: true, align: "right" });
    w.text("Subtotal", right, { bold: true, align: "right" });
    w.down(16);
    w.paragraph(s.itemName, MARGIN, 120);
    w.text(s.quantity.toLocaleString("id-ID"), MARGIN + 170, { align: "right" });
    w.text(formatRupiah(s.pricePerUnit), MARGIN + 265, { align: "right" });
    w.text(formatRupiah(totalOf(s)), right, { align: "right" });
    w.rule(10);

    amountRow(w, "Total", formatRupiah(totalOf(s)));
    if (paidOf(s) > 0) amountRow(w, "Sudah dibayar", formatRupiah(paidOf(s)));
    amountRow(w, "Sisa tagihan", formatRupiah(remainingOf(s)), true);
    if (s.dueDate) {
      w.down(4);
      w.text(`Mohon dilunasi paling lambat ${formatPlainDate(s.dueDate)}.`, MARGIN, { color: MUTED });
      w.down(14);
    }
    signatures(w, ["Hormat kami"], { "Hormat kami": issuer.name });
  }

  if (kind === "kwitansi") {
    const received = paidOf(s);
    field(w, "Sudah terima dari", s.owner, MARGIN, 100);
    field(w, "Uang sejumlah", formatRupiah(received), MARGIN, 100);
    w.down(-2);
    w.paragraph(`Terbilang: ${terbilangRupiah(received)}`, MARGIN + 100, w.width - 100, { size: 8.5, color: MUTED });
    w.down(17);
    field(
      w,
      "Untuk pembayaran",
      `${s.itemName}, ${s.quantity.toLocaleString("id-ID")} x ${formatRupiah(s.pricePerUnit)}, dikirim ${formatPlainDate(s.shipmentDate)}`,
      MARGIN,
      100,
    );
    w.rule(6);

    w.text("Tanggal bayar", MARGIN, { bold: true });
    w.text("Keterangan", MARGIN + 110, { bold: true });
    w.text("Jumlah", right, { bold: true, align: "right" });
    w.down(16);
    for (const p of s.payments) {
      w.text(formatPlainDate(p.paidOn), MARGIN);
      w.text(p.note ?? "-", MARGIN + 110, { color: MUTED });
      w.text(formatRupiah(p.amount), right, { align: "right" });
      w.down(15);
    }
    w.rule(4);

    amountRow(w, "Total tagihan", formatRupiah(totalOf(s)));
    amountRow(w, "Total diterima", formatRupiah(received));
    const remaining = remainingOf(s);
    amountRow(w, remaining === 0 ? "Status" : "Sisa tagihan", remaining === 0 ? "LUNAS" : formatRupiah(remaining), true);
    signatures(w, ["Penerima uang"], { "Penerima uang": issuer.name });
  }

  return pdf.save();
}
