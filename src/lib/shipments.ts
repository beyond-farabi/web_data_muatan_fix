import type { Shipment } from "@/generated/prisma";

// Bentuk data yang dikirim ke browser. Tanggal diubah jadi string ISO
// supaya jelas apa yang menyeberang dari server ke client, dan userId tidak ikut.
export type ShipmentDTO = {
  id: string;
  title: string;
  shipmentDate: string;
  itemName: string;
  quantity: number;
  pricePerUnit: number;
  driver: string;
  owner: string;
  deliveredAt: string | null;
  paidAt: string | null;
};

export function toShipmentDTO(s: Shipment): ShipmentDTO {
  return {
    id: s.id,
    title: s.title,
    shipmentDate: s.shipmentDate.toISOString(),
    itemName: s.itemName,
    quantity: s.quantity,
    pricePerUnit: s.pricePerUnit,
    driver: s.driver,
    owner: s.owner,
    deliveredAt: s.deliveredAt?.toISOString() ?? null,
    paidAt: s.paidAt?.toISOString() ?? null,
  };
}

// Total dihitung, tidak disimpan. Satu fakta, satu tempat.
export function totalOf(s: Pick<ShipmentDTO, "quantity" | "pricePerUnit">) {
  return s.quantity * s.pricePerUnit;
}
