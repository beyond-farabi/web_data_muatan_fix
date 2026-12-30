import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseJson, unauthorized } from "@/lib/http";
import { parseDateInput } from "@/lib/format";
import { toShipmentDTO, withPayments } from "@/lib/shipments";
import { shipmentInput } from "@/lib/validation";

// GET /api/shipments — daftar milik user yang sedang login
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const shipments = await prisma.shipment.findMany({
    where: { userId: user.id },
    include: withPayments,
    orderBy: [{ shipmentDate: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(shipments.map(toShipmentDTO));
}

// POST /api/shipments — buat catatan baru
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseJson(request, shipmentInput);
  if (!parsed.ok) return parsed.response;
  const { shipmentDate, dueDate, ...rest } = parsed.data;

  const shipment = await prisma.shipment.create({
    data: {
      ...rest,
      shipmentDate: parseDateInput(shipmentDate),
      dueDate: dueDate ? parseDateInput(dueDate) : null,
      // userId diambil dari sesi, BUKAN dari body. Kalau dari body,
      // siapa pun bisa membuat catatan atas nama orang lain.
      userId: user.id,
    },
    include: withPayments,
  });

  return NextResponse.json(toShipmentDTO(shipment), { status: 201 });
}
