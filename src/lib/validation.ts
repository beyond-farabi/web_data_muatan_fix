import { z } from "zod";

// Satu tempat untuk semua aturan data. Dipakai di server (wajib) dan bisa
// dipakai ulang di mana pun. Validasi di browser hanya untuk kenyamanan;
// yang benar-benar menjaga database adalah pemeriksaan di server.

const requiredText = (label: string, max = 120) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(max, `${label} maksimal ${max} karakter`);

const positiveInt = (label: string, max: number) =>
  z.coerce
    .number({ error: `${label} harus berupa angka` })
    .int(`${label} harus bilangan bulat`)
    .positive(`${label} harus lebih dari 0`)
    .max(max, `${label} terlalu besar`);

const dateString = z
  .string({ error: "Tanggal wajib diisi" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi")
  .refine(
    (value) => !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()),
    "Tanggal tidak valid",
  );

export const shipmentInput = z.object({
  title: requiredText("Judul"),
  shipmentDate: dateString,
  itemName: requiredText("Jenis barang"),
  quantity: positiveInt("Jumlah", 1_000_000),
  // Batas di bawah nilai maksimum kolom INTEGER Postgres (2.147.483.647).
  pricePerUnit: positiveInt("Harga", 1_000_000_000),
  driver: requiredText("Sopir", 80),
  owner: requiredText("Pemilik", 80),
});

// PATCH boleh mengirim sebagian kolom saja, plus dua saklar status.
export const shipmentUpdate = shipmentInput.partial().extend({
  delivered: z.boolean().optional(),
  paid: z.boolean().optional(),
});

export const registerInput = z.object({
  name: requiredText("Nama", 60),
  email: z.email("Format email tidak valid").trim().toLowerCase(),
  password: z
    .string({ error: "Kata sandi wajib diisi" })
    .min(8, "Kata sandi minimal 8 karakter")
    .max(72, "Kata sandi maksimal 72 karakter"),
});

export const loginInput = z.object({
  email: z.string({ error: "Email wajib diisi" }).trim().toLowerCase().min(1, "Email wajib diisi"),
  password: z.string({ error: "Kata sandi wajib diisi" }).min(1, "Kata sandi wajib diisi"),
});

export type ShipmentInput = z.infer<typeof shipmentInput>;
export type FieldErrors = Record<string, string>;

// Ambil satu pesan pertama per kolom, bentuk yang mudah ditampilkan di form.
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const flat = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  const result: FieldErrors = {};
  for (const [field, messages] of Object.entries(flat)) {
    if (messages && messages.length > 0) result[field] = messages[0];
  }
  return result;
}
