import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { displayBusinessName, getCurrentUser } from "@/lib/auth";
import { notFound, unauthorized } from "@/lib/http";
import { DOCUMENT_KINDS, documentFilename, renderDocument, type DocumentKind } from "@/lib/documents";
import { toShipmentDTO, withPayments } from "@/lib/shipments";

// GET /api/shipments/:id/documents/nota | kwitansi | surat-jalan  ->  file PDF
export async function GET(_request: Request, ctx: RouteContext<"/api/shipments/[id]/documents/[kind]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id, kind } = await ctx.params;

  if (!DOCUMENT_KINDS.includes(kind as DocumentKind)) {
    return NextResponse.json({ message: "Jenis dokumen tidak dikenal" }, { status: 404 });
  }

  const shipment = await prisma.shipment.findFirst({
    where: { id, userId: user.id },
    include: withPayments,
  });
  if (!shipment) return notFound();

  const dto = toShipmentDTO(shipment);
  if (kind === "kwitansi" && dto.payments.length === 0) {
    return NextResponse.json({ message: "Belum ada pembayaran untuk dibuatkan kwitansi" }, { status: 409 });
  }

  const bytes = await renderDocument(kind as DocumentKind, dto, {
    name: displayBusinessName(user),
    phone: user.businessPhone,
    address: user.businessAddress,
  });

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      // inline: dibuka di browser; filename dipakai saat disimpan atau dibagikan
      "Content-Disposition": `inline; filename="${documentFilename(kind as DocumentKind, dto)}"`,
      // berisi data tagihan: jangan disimpan oleh cache bersama
      "Cache-Control": "private, no-store",
    },
  });
}
