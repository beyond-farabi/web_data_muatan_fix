import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseJson, unauthorized } from "@/lib/http";
import { accountInput } from "@/lib/validation";

// PATCH /api/account — nama, profil usaha, dan pesan pengingat buatan sendiri
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseJson(request, accountInput);
  if (!parsed.ok) return parsed.response;

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: parsed.data,
    select: {
      name: true,
      businessName: true,
      businessPhone: true,
      businessAddress: true,
      reminderTemplate: true,
    },
  });

  return NextResponse.json(updated);
}
