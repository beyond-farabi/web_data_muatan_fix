import { formatPlainDate, formatRupiah } from "./format";
import { paidOf, remainingOf, totalOf, type ShipmentDTO } from "./shipments";

// Pesan WhatsApp disusun dari template berisi penanda seperti {pemilik}.
// Template bawaan sengaja pendek dan ditulis seperti orang mengetik di HP,
// supaya penerima tidak merasa sedang ditagih mesin.

export const PLACEHOLDERS = [
  { key: "pemilik", hint: "nama pemilik barang" },
  { key: "judul", hint: "judul catatan" },
  { key: "tanggal", hint: "tanggal pengiriman" },
  { key: "barang", hint: "jenis barang" },
  { key: "jumlah", hint: "jumlah barang" },
  { key: "total", hint: "total tagihan" },
  { key: "dibayar", hint: "yang sudah dibayar" },
  { key: "sisa", hint: "sisa tagihan" },
  { key: "jatuh_tempo", hint: "tanggal jatuh tempo" },
  { key: "nama_usaha", hint: "nama usaha Anda" },
] as const;

export type PlaceholderKey = (typeof PLACEHOLDERS)[number]["key"];
export type TemplateValues = Record<PlaceholderKey, string>;

export const PRESETS = [
  {
    id: "biasa",
    label: "Pengingat biasa",
    text:
      "Halo {pemilik}, mau mengingatkan pembayaran kiriman {barang} tanggal {tanggal}. " +
      "Sisanya {sisa} dari total {total}. Kalau sudah ditransfer, tolong dikabari ya. Terima kasih.\n\n{nama_usaha}",
  },
  {
    id: "terlambat",
    label: "Sudah lewat jatuh tempo",
    text:
      "Halo {pemilik}, tagihan kiriman {barang} tanggal {tanggal} sudah lewat jatuh tempo ({jatuh_tempo}). " +
      "Sisa yang belum dibayar {sisa}. Mohon dibantu pelunasannya, atau kabari saja kalau ada kendala. Terima kasih.\n\n{nama_usaha}",
  },
  {
    id: "terima-kasih",
    label: "Terima kasih, sudah lunas",
    text:
      "Halo {pemilik}, pembayaran kiriman {barang} tanggal {tanggal} sebesar {total} sudah kami terima lunas. " +
      "Terima kasih banyak.\n\n{nama_usaha}",
  },
] as const;

export function templateValues(s: ShipmentDTO, businessName: string): TemplateValues {
  return {
    pemilik: s.owner,
    judul: s.title,
    tanggal: formatPlainDate(s.shipmentDate),
    barang: s.itemName,
    jumlah: s.quantity.toLocaleString("id-ID"),
    total: formatRupiah(totalOf(s)),
    dibayar: formatRupiah(paidOf(s)),
    sisa: formatRupiah(remainingOf(s)),
    jatuh_tempo: s.dueDate ? formatPlainDate(s.dueDate) : "belum ditentukan",
    nama_usaha: businessName,
  };
}

// Ganti setiap {penanda} yang dikenal. Penanda yang salah ketik dibiarkan apa adanya,
// supaya kelihatan di pratinjau dan bisa diperbaiki sebelum dikirim.
export function renderTemplate(template: string, values: TemplateValues): string {
  return template.replace(/\{([a-z_]+)\}/g, (match, key: string) =>
    key in values ? values[key as PlaceholderKey] : match,
  );
}
