import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notFound, parseJson, unauthorized } from "@/lib/http";
import { parseDateInput } from "@/lib/format";
import { toShipmentDTO } from "@/lib/shipments";
import { shipmentUpdate } from "@/lib/validation";

// PATCH /api/shipments/:id — ubah isi, tandai terkirim, atau tandai lunas
export async function PATCH(request: Request, ctx: RouteContext<"/api/shipments/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const parsed = await parseJson(request, shipmentUpdate);
  if (!parsed.ok) return parsed.response;
  const { delivered, paid, shipmentDate, ...fields } = parsed.data;

  const data: Prisma.ShipmentUpdateManyMutationInput = { ...fields };
  if (shipmentDate !== undefined) data.shipmentDate = parseDateInput(shipmentDate);
  if (delivered !== undefined) data.deliveredAt = delivered ? new Date() : null;
  if (paid !== undefined) data.paidAt = paid ? new Date() : null;

  // `where` memuat id DAN userId. Catatan milik orang lain dianggap tidak ada,
  // jadi menebak id orang lain tidak membuka apa pun.
  const result = await prisma.shipment.updateMany({
    where: { id, userId: user.id },
    data,
  });
  if (result.count === 0) return notFound();

  const updated = await prisma.shipment.findUniqueOrThrow({ where: { id } });
  return NextResponse.json(toShipmentDTO(updated));
}

// DELETE /api/shipments/:id
export async function DELETE(_request: Request, ctx: RouteContext<"/api/shipments/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const result = await prisma.shipment.deleteMany({ where: { id, userId: user.id } });
  if (result.count === 0) return notFound();

  return new NextResponse(null, { status: 204 });
}
