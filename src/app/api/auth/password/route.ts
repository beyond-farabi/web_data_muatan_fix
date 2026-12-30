import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPassword, getCurrentUser, hashPassword, revokeOtherSessions } from "@/lib/auth";
import { parseJson, unauthorized } from "@/lib/http";
import { passwordChange } from "@/lib/validation";

// POST /api/auth/password — ganti sandi. Wajib menyertakan sandi lama, supaya orang
// yang kebetulan memegang HP yang sedang login tidak bisa merebut akun.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseJson(request, passwordChange);
  if (!parsed.ok) return parsed.response;
  const { currentPassword, newPassword } = parsed.data;

  if (!(await checkPassword(user.id, currentPassword))) {
    return NextResponse.json(
      { message: "Ada isian yang perlu diperbaiki", errors: { currentPassword: "Sandi lama salah" } },
      { status: 400 },
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  await revokeOtherSessions(user.id);

  return new NextResponse(null, { status: 204 });
}
