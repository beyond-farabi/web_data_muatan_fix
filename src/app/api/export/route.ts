import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { todayInputValue } from "@/lib/format";
import { filterByMonth, summarizeByOwner } from "@/lib/report";
import { paidOf, paymentStatus, remainingOf, toShipmentDTO, totalOf, withPayments, type ShipmentDTO } from "@/lib/shipments";

// GET /api/export?format=xlsx[&bulan=2026-12]  -> rekap untuk dibuka di Excel
// GET /api/export?format=json                  -> SEMUA data milik akun ini (cadangan pribadi)
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const url = new URL(request.url);
  const format = url.searchParams.get("format");
  const month = url.searchParams.get("bulan");
  if (format !== "xlsx" && format !== "json") {
    return NextResponse.json({ message: "format harus xlsx atau json" }, { status: 400 });
  }
  if (month !== null && !/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json({ message: "bulan harus berformat YYYY-MM" }, { status: 400 });
  }

  const shipments = (
    await prisma.shipment.findMany({
      where: { userId: user.id },
      include: withPayments,
      orderBy: { shipmentDate: "asc" },
    })
  ).map(toShipmentDTO);

  const today = todayInputValue();
  const headers = { "Cache-Control": "private, no-store" };

  if (format === "json") {
    const body = {
      exportedAt: new Date().toISOString(),
      account: {
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        businessPhone: user.businessPhone,
        businessAddress: user.businessAddress,
        reminderTemplate: user.reminderTemplate,
      },
      shipments,
    };
    return new NextResponse(JSON.stringify(body, null, 2), {
      headers: {
        ...headers,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="papan-muatan-${today}.json"`,
      },
    });
  }

  const selected = filterByMonth(shipments, month);
  const buffer = await buildWorkbook(selected, today);
  const name = month ? `rekap-${month}.xlsx` : `rekap-semua-${today}.xlsx`;
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      ...headers,
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
    },
  });
}

const RUPIAH = '"Rp "#,##0';
const DATE = "dd/mm/yyyy";
const STATUS_LABEL = { unpaid: "Belum bayar", partial: "Dicicil", paid: "Lunas" } as const;

async function buildWorkbook(shipments: ShipmentDTO[], today: string) {
  const book = new ExcelJS.Workbook();
  book.creator = "Papan Muatan";

  const main = book.addWorksheet("Pengiriman", { views: [{ state: "frozen", ySplit: 1 }] });
  main.columns = [
    { header: "Tanggal kirim", key: "date", width: 13, style: { numFmt: DATE } },
    { header: "Judul", key: "title", width: 26 },
    { header: "Barang", key: "item", width: 24 },
    { header: "Jumlah", key: "qty", width: 9 },
    { header: "Harga satuan", key: "price", width: 14, style: { numFmt: RUPIAH } },
    { header: "Total", key: "total", width: 15, style: { numFmt: RUPIAH } },
    { header: "Dibayar", key: "paid", width: 15, style: { numFmt: RUPIAH } },
    { header: "Sisa", key: "remaining", width: 15, style: { numFmt: RUPIAH } },
    { header: "Status bayar", key: "status", width: 13 },
    { header: "Jatuh tempo", key: "due", width: 13, style: { numFmt: DATE } },
    { header: "Sopir", key: "driver", width: 16 },
    { header: "Pemilik", key: "owner", width: 20 },
    { header: "WhatsApp pemilik", key: "phone", width: 17 },
    { header: "Terkirim", key: "delivered", width: 10 },
  ];
  for (const s of shipments) {
    main.addRow({
      date: new Date(s.shipmentDate),
      title: s.title,
      item: s.itemName,
      qty: s.quantity,
      price: s.pricePerUnit,
      total: totalOf(s),
      paid: Math.min(paidOf(s), totalOf(s)),
      remaining: remainingOf(s),
      status: STATUS_LABEL[paymentStatus(s)],
      due: s.dueDate ? new Date(s.dueDate) : null,
      driver: s.driver,
      owner: s.owner,
      phone: s.ownerPhone ?? "",
      delivered: s.deliveredAt ? "Ya" : "Belum",
    });
  }

  const payments = book.addWorksheet("Pembayaran", { views: [{ state: "frozen", ySplit: 1 }] });
  payments.columns = [
    { header: "Tanggal bayar", key: "date", width: 13, style: { numFmt: DATE } },
    { header: "Judul", key: "title", width: 26 },
    { header: "Pemilik", key: "owner", width: 20 },
    { header: "Jumlah", key: "amount", width: 15, style: { numFmt: RUPIAH } },
    { header: "Keterangan", key: "note", width: 28 },
  ];
  for (const s of shipments) {
    for (const p of s.payments) {
      payments.addRow({ date: new Date(p.paidOn), title: s.title, owner: s.owner, amount: p.amount, note: p.note ?? "" });
    }
  }

  const owners = book.addWorksheet("Per pemilik", { views: [{ state: "frozen", ySplit: 1 }] });
  owners.columns = [
    { header: "Pemilik", key: "owner", width: 24 },
    { header: "Catatan", key: "count", width: 9 },
    { header: "Tagihan", key: "billed", width: 15, style: { numFmt: RUPIAH } },
    { header: "Dibayar", key: "paid", width: 15, style: { numFmt: RUPIAH } },
    { header: "Sisa", key: "remaining", width: 15, style: { numFmt: RUPIAH } },
    { header: "Lewat jatuh tempo", key: "overdue", width: 17, style: { numFmt: RUPIAH } },
  ];
  for (const row of summarizeByOwner(shipments, today)) owners.addRow(row);

  for (const sheet of [main, payments, owners]) {
    sheet.getRow(1).font = { bold: true };
  }

  return book.xlsx.writeBuffer();
}
