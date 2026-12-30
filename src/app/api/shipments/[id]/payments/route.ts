import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notFound, parseJson, unauthorized } from "@/lib/http";
import { formatRupiah, parseDateInput } from "@/lib/format";
import { remainingOf, toShipmentDTO, withPayments } from "@/lib/shipments";
import { paymentInput } from "@/lib/validation";

// POST /api/shipments/:id/payments — catat uang yang diterima (DP, cicilan, pelunasan)
export async function POST(request: Request, ctx: RouteContext<"/api/shipments/[id]/payments">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const parsed = await parseJson(request, paymentInput);
  if (!parsed.ok) return parsed.response;

  const shipment = await prisma.shipment.findFirst({
    where: { id, userId: user.id },
    include: withPayments,
  });
  if (!shipment) return notFound();

  // Tidak boleh membayar lebih dari sisa. Kelebihan bayar biasanya salah ketik
  // (satu nol kebanyakan), dan lebih baik ditolak daripada diam-diam diterima.
  const remaining = remainingOf(shipment);
  if (parsed.data.amount > remaining) {
    return NextResponse.json(
      {
        message: "Ada isian yang perlu diperbaiki",
        errors: {
          amount:
            remaining === 0
              ? "Catatan ini sudah lunas"
              : `Melebihi sisa tagihan (${formatRupiah(remaining)})`,
        },
      },
      { status: 400 },
    );
  }

  await prisma.payment.create({
    data: {
      shipmentId: shipment.id,
      amount: parsed.data.amount,
      paidOn: parseDateInput(parsed.data.paidOn),
      note: parsed.data.note ?? null,
    },
  });

  const updated = await prisma.shipment.findUniqueOrThrow({
    where: { id: shipment.id },
    include: withPayments,
  });
  return NextResponse.json(toShipmentDTO(updated), { status: 201 });
}
