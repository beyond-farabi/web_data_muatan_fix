import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notFound, unauthorized } from "@/lib/http";
import { toShipmentDTO, withPayments } from "@/lib/shipments";

// DELETE /api/shipments/:id/payments/:paymentId — batalkan satu pembayaran yang salah catat
export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/shipments/[id]/payments/[paymentId]">,
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id, paymentId } = await ctx.params;

  // Pembayaran hanya bisa dihapus lewat catatan milik user ini.
  // Relasi `shipment: { userId }` membuat Prisma menambahkan JOIN pemeriksaan pemilik.
  const result = await prisma.payment.deleteMany({
    where: { id: paymentId, shipmentId: id, shipment: { userId: user.id } },
  });
  if (result.count === 0) return notFound();

  const updated = await prisma.shipment.findUniqueOrThrow({
    where: { id },
    include: withPayments,
  });
  return NextResponse.json(toShipmentDTO(updated));
}
