import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { parseJson } from "@/lib/http";
import { registerInput } from "@/lib/validation";

// POST /api/auth/register
export async function POST(request: Request) {
  const parsed = await parseJson(request, registerInput);
  if (!parsed.ok) return parsed.response;
  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { message: "Ada isian yang perlu diperbaiki", errors: { email: "Email ini sudah terdaftar" } },
      { status: 409 },
    );
  }

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password) },
  });

  await createSession(user.id);
  return NextResponse.json({ id: user.id, name: user.name }, { status: 201 });
}
