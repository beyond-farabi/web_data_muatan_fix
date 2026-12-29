import type { FieldErrors } from "./validation";

// Pembungkus fetch untuk komponen di browser. Satu tempat untuk
// menangani error jaringan dan membaca pesan error dari server.

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; errors: FieldErrors };

export async function sendJson<T = unknown>(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: "Tidak bisa terhubung ke server. Periksa koneksi.", errors: {} };
  }

  // 204 No Content tidak punya body
  const payload = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    return {
      ok: false,
      message: payload?.message ?? `Server menolak permintaan (${response.status})`,
      errors: payload?.errors ?? {},
    };
  }

  return { ok: true, data: payload as T };
}
