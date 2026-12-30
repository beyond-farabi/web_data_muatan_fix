import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notFound, parseJson, unauthorized } from "@/lib/http";
import { parseDateInput } from "@/lib/format";
import { toShipmentDTO, withPayments } from "@/lib/shipments";
import { shipmentUpdate, totalWithinLimit } from "@/lib/validation";

// PATCH /api/shipments/:id — ubah isi atau tandai terkirim
export async function PATCH(request: Request, ctx: RouteContext<"/api/shipments/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const parsed = await parseJson(request, shipmentUpdate);
  if (!parsed.ok) return parsed.response;
  const { delivered, shipmentDate, dueDate, ...fields } = parsed.data;

  // `where` memuat id DAN userId. Catatan milik orang lain dianggap tidak ada,
  // jadi menebak id orang lain tidak membuka apa pun.
  const existing = await prisma.shipment.findFirst({ where: { id, userId: user.id } });
  if (!existing) return notFound();

  // Batas total diperiksa dengan nilai gabungan: yang dikirim + yang sudah ada.
  const quantity = fields.quantity ?? existing.quantity;
  const pricePerUnit = fields.pricePerUnit ?? existing.pricePerUnit;
  if (!totalWithinLimit(quantity, pricePerUnit)) {
    return NextResponse.json(
      { message: "Ada isian yang perlu diperbaiki", errors: { pricePerUnit: "Total tagihan terlalu besar" } },
      { status: 400 },
    );
  }

  const data: Prisma.ShipmentUpdateInput = { ...fields };
  if (shipmentDate !== undefined) data.shipmentDate = parseDateInput(shipmentDate);
  if (dueDate !== undefined) data.dueDate = dueDate ? parseDateInput(dueDate) : null;
  if (delivered !== undefined) data.deliveredAt = delivered ? new Date() : null;

  const updated = await prisma.shipment.update({
    where: { id: existing.id },
    data,
    include: withPayments,
  });
  return NextResponse.json(toShipmentDTO(updated));
}

// DELETE /api/shipments/:id — pembayarannya ikut terhapus (onDelete: Cascade)
export async function DELETE(_request: Request, ctx: RouteContext<"/api/shipments/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const result = await prisma.shipment.deleteMany({ where: { id, userId: user.id } });
  if (result.count === 0) return notFound();

  return new NextResponse(null, { status: 204 });
}
