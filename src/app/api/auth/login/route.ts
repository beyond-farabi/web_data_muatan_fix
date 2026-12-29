import { NextResponse } from "next/server";
import { createSession, verifyLogin } from "@/lib/auth";
import { parseJson } from "@/lib/http";
import { loginInput } from "@/lib/validation";

// POST /api/auth/login
export async function POST(request: Request) {
  const parsed = await parseJson(request, loginInput);
  if (!parsed.ok) return parsed.response;

  const user = await verifyLogin(parsed.data.email, parsed.data.password);
  if (!user) {
    // Pesan sengaja sama untuk email salah dan sandi salah.
    return NextResponse.json({ message: "Email atau kata sandi salah" }, { status: 401 });
  }

  await createSession(user.id);
  return NextResponse.json({ id: user.id, name: user.name });
}
