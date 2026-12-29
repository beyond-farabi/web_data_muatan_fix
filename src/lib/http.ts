import { NextResponse } from "next/server";
import type { z } from "zod";
import { toFieldErrors } from "./validation";

// Hasil membaca body: berhasil berisi data yang sudah divalidasi,
// gagal berisi Response siap dikirim balik.
type ParseResult<T> = { ok: true; data: T } | { ok: false; response: NextResponse };

export async function parseJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<ParseResult<z.infer<T>>> {
  // Hanya menerima JSON. Form HTML dari situs lain tidak bisa mengirim
  // application/json tanpa izin browser, jadi ini sekaligus lapisan pertahanan CSRF.
  const type = request.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) {
    return {
      ok: false,
      response: NextResponse.json({ message: "Body harus berupa JSON" }, { status: 415 }),
    };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ message: "JSON tidak bisa dibaca" }, { status: 400 }),
    };
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Ada isian yang perlu diperbaiki", errors: toFieldErrors(result.error) },
        { status: 400 },
      ),
    };
  }

  return { ok: true, data: result.data };
}

export function unauthorized() {
  return NextResponse.json({ message: "Silakan masuk terlebih dahulu" }, { status: 401 });
}

export function notFound() {
  return NextResponse.json({ message: "Catatan tidak ditemukan" }, { status: 404 });
}
