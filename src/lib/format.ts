// Fungsi murni untuk tampilan. Tidak menyentuh database, jadi mudah dites.

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  // Intl memakai spasi tak-putus setelah "Rp"; diganti spasi biasa supaya rapi saat disalin.
  return rupiah.format(amount).replace(/\u00a0/g, " ");
}

// Tanggal pengiriman disimpan sebagai tengah malam UTC (lihat parseDateInput).
// Karena itu tampilannya juga harus dibaca dalam UTC, kalau tidak di zona WIB
// tanggalnya bisa tampil benar, tapi di zona lain bergeser sehari.
const longDate = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

const plainDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatShipmentDate(iso: string): string {
  return longDate.format(new Date(iso));
}

// "28 Desember 2026". Untuk tanggal kalender (pengiriman, jatuh tempo, pembayaran)
// di pesan WhatsApp dan dokumen, tanpa nama hari.
export function formatPlainDate(iso: string): string {
  return plainDate.format(new Date(iso));
}

// Untuk waktu kejadian (kapan lunas, kapan terkirim) yang dicatat dengan jam asli.
export function formatEventDate(iso: string): string {
  return shortDate.format(new Date(iso));
}

// "2026-12-29" -> Date pada 2026-12-29T00:00:00Z
export function parseDateInput(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// Date/ISO -> "2026-12-29", untuk mengisi <input type="date"> saat mengubah catatan.
export function toDateInputValue(iso: string): string {
  return iso.slice(0, 10);
}

export function todayInputValue(): string {
  // Tanggal hari ini menurut WIB, bukan menurut UTC.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    new Date(),
  );
}
