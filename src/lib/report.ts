import { isOverdue, paidOf, remainingOf, totalOf, type ShipmentDTO } from "./shipments";

// Perhitungan rekap piutang. Fungsi murni: masuk daftar catatan, keluar angka.
// Tidak menyentuh database, jadi bisa dites dan dipakai ulang untuk halaman maupun Excel.

export type OwnerSummary = {
  owner: string;
  count: number;
  billed: number;
  paid: number;
  remaining: number;
  overdue: number;
};

// "2026-12" untuk shipmentDate 2026-12-28
export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

export function formatMonth(key: string) {
  return monthLabel.format(new Date(`${key}-01T00:00:00Z`));
}

export function availableMonths(shipments: ShipmentDTO[]) {
  return [...new Set(shipments.map((s) => monthKey(s.shipmentDate)))].sort().reverse();
}

export function filterByMonth(shipments: ShipmentDTO[], month: string | null) {
  return month ? shipments.filter((s) => monthKey(s.shipmentDate) === month) : shipments;
}

// Pemilik dikelompokkan tanpa membedakan huruf besar-kecil dan spasi berlebih,
// karena "Toko Amin" dan "toko amin " ditulis tangan oleh orang yang sama.
export function summarizeByOwner(shipments: ShipmentDTO[], today: string): OwnerSummary[] {
  const groups = new Map<string, OwnerSummary>();
  for (const s of shipments) {
    const key = s.owner.trim().toLowerCase().replace(/\s+/g, " ");
    const row = groups.get(key) ?? { owner: s.owner.trim(), count: 0, billed: 0, paid: 0, remaining: 0, overdue: 0 };
    row.count += 1;
    row.billed += totalOf(s);
    row.paid += Math.min(paidOf(s), totalOf(s));
    row.remaining += remainingOf(s);
    if (isOverdue(s, today)) row.overdue += remainingOf(s);
    groups.set(key, row);
  }
  return [...groups.values()].sort((a, b) => b.remaining - a.remaining || a.owner.localeCompare(b.owner));
}

export function totals(rows: OwnerSummary[]) {
  return rows.reduce(
    (sum, r) => ({
      count: sum.count + r.count,
      billed: sum.billed + r.billed,
      paid: sum.paid + r.paid,
      remaining: sum.remaining + r.remaining,
      overdue: sum.overdue + r.overdue,
    }),
    { count: 0, billed: 0, paid: 0, remaining: 0, overdue: 0 },
  );
}
