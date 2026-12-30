import { z } from "zod";
import { normalizePhone } from "./phone";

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

// Total tagihan (jumlah x harga) disimpan sebagai INTEGER di tabel Payment,
// jadi dibatasi di bawah nilai maksimum INTEGER Postgres (2.147.483.647).
export const MAX_TOTAL = 2_000_000_000;

export function totalWithinLimit(quantity: number, pricePerUnit: number) {
  return quantity * pricePerUnit <= MAX_TOTAL;
}

// Teks opsional: string kosong dari form dianggap "tidak diisi" (null).
const optionalText = (label: string, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max, `${label} maksimal ${max} karakter`).nullable(),
  );

const optionalDate = z.preprocess((v) => (v === "" ? null : v), dateString.nullable());

const optionalPhone = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z
    .string()
    .nullable()
    .transform((value, ctx) => {
      if (value === null) return null;
      const normalized = normalizePhone(value);
      if (!normalized) {
        ctx.addIssue({ code: "custom", message: "Nomor HP tidak valid, contoh: 0812 3456 7890" });
        return z.NEVER;
      }
      return normalized;
    }),
);

const shipmentFields = z.object({
  title: requiredText("Judul"),
  shipmentDate: dateString,
  itemName: requiredText("Jenis barang"),
  quantity: positiveInt("Jumlah", 1_000_000),
  pricePerUnit: positiveInt("Harga", 1_000_000_000),
  driver: requiredText("Sopir", 80),
  owner: requiredText("Pemilik", 80),
  ownerPhone: optionalPhone.optional(),
  dueDate: optionalDate.optional(),
});

export const shipmentInput = shipmentFields.superRefine((data, ctx) => {
  if (!totalWithinLimit(data.quantity, data.pricePerUnit)) {
    ctx.addIssue({ code: "custom", path: ["pricePerUnit"], message: "Total tagihan terlalu besar" });
  }
});

// PATCH boleh mengirim sebagian kolom saja, plus saklar status terkirim.
// Status lunas tidak lagi disaklar: ia mengikuti jumlah pembayaran.
export const shipmentUpdate = shipmentFields.partial().extend({
  delivered: z.boolean().optional(),
});

export const paymentInput = z.object({
  amount: positiveInt("Jumlah bayar", MAX_TOTAL),
  paidOn: dateString,
  note: optionalText("Catatan", 120).optional(),
});

export const accountInput = z.object({
  name: requiredText("Nama", 60),
  businessName: optionalText("Nama usaha", 80).optional(),
  businessPhone: optionalPhone.optional(),
  businessAddress: optionalText("Alamat", 200).optional(),
  reminderTemplate: optionalText("Pesan", 1000).optional(),
});

export const passwordChange = z.object({
  currentPassword: z.string({ error: "Sandi lama wajib diisi" }).min(1, "Sandi lama wajib diisi"),
  newPassword: z
    .string({ error: "Sandi baru wajib diisi" })
    .min(8, "Sandi baru minimal 8 karakter")
    .max(72, "Sandi baru maksimal 72 karakter"),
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
