import type { Payment, Shipment } from "@/generated/prisma";

// Bentuk data yang dikirim ke browser. Tanggal diubah jadi string ISO
// supaya jelas apa yang menyeberang dari server ke client, dan userId tidak ikut.
export type PaymentDTO = {
  id: string;
  amount: number;
  paidOn: string;
  note: string | null;
};

export type ShipmentDTO = {
  id: string;
  title: string;
  shipmentDate: string;
  itemName: string;
  quantity: number;
  pricePerUnit: number;
  driver: string;
  owner: string;
  ownerPhone: string | null;
  dueDate: string | null;
  deliveredAt: string | null;
  payments: PaymentDTO[];
};

export type ShipmentWithPayments = Shipment & { payments: Payment[] };

// Dipakai di setiap query supaya pembayaran selalu ikut terbaca, urut dari yang lama.
export const withPayments = { payments: { orderBy: { paidOn: "asc" } } } as const;

export function toShipmentDTO(s: ShipmentWithPayments): ShipmentDTO {
  return {
    id: s.id,
    title: s.title,
    shipmentDate: s.shipmentDate.toISOString(),
    itemName: s.itemName,
    quantity: s.quantity,
    pricePerUnit: s.pricePerUnit,
    driver: s.driver,
    owner: s.owner,
    ownerPhone: s.ownerPhone,
    dueDate: s.dueDate?.toISOString() ?? null,
    deliveredAt: s.deliveredAt?.toISOString() ?? null,
    payments: s.payments.map((p) => ({
      id: p.id,
      amount: p.amount,
      paidOn: p.paidOn.toISOString(),
      note: p.note,
    })),
  };
}

// ---------- Angka turunan. Tidak ada yang disimpan; semuanya dihitung. ----------

type Billable = Pick<ShipmentDTO, "quantity" | "pricePerUnit"> & {
  payments: Pick<PaymentDTO, "amount">[];
};

export function totalOf(s: Pick<ShipmentDTO, "quantity" | "pricePerUnit">) {
  return s.quantity * s.pricePerUnit;
}

export function paidOf(s: Billable) {
  return s.payments.reduce((sum, p) => sum + p.amount, 0);
}

export function remainingOf(s: Billable) {
  return Math.max(totalOf(s) - paidOf(s), 0);
}

export type PaymentStatus = "unpaid" | "partial" | "paid";

export function paymentStatus(s: Billable): PaymentStatus {
  const paid = paidOf(s);
  if (paid >= totalOf(s)) return "paid";
  return paid > 0 ? "partial" : "unpaid";
}

// `today` berformat "YYYY-MM-DD" (tanggal WIB). Lewat jatuh tempo = sudah melewati
// tanggalnya DAN masih ada sisa. Yang sudah lunas tidak pernah dianggap terlambat.
export function isOverdue(s: Billable & Pick<ShipmentDTO, "dueDate">, today: string) {
  if (!s.dueDate || remainingOf(s) === 0) return false;
  return s.dueDate.slice(0, 10) < today;
}

export function daysLate(dueDate: string, today: string) {
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${dueDate.slice(0, 10)}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}
