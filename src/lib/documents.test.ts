import { describe, expect, it } from "vitest";
import { documentNumber, pdfSafe, renderDocument } from "./documents";
import type { ShipmentDTO } from "./shipments";

const shipment: ShipmentDTO = {
  id: "cmy8l4rav0001bc7dasljxzym",
  title: "Kirim ke Praya",
  shipmentDate: "2026-12-28T00:00:00.000Z",
  itemName: "Besi beton",
  quantity: 120,
  pricePerUnit: 65_000,
  driver: "Pak Hendra",
  owner: "CV Ratna",
  ownerPhone: null,
  dueDate: null,
  deliveredAt: null,
  payments: [{ id: "p1", amount: 2_000_000, paidOn: "2026-12-28T00:00:00.000Z", note: "DP" }],
};

describe("dokumen", () => {
  it("nomor dokumen stabil dari jenis, tanggal, dan id", () => {
    expect(documentNumber("nota", shipment)).toBe("NT-20261228-JXZYM");
  });

  it("mengganti karakter yang tidak bisa ditulis font PDF", () => {
    expect(pdfSafe("Semen 😀 50 kg")).toBe("Semen ? 50 kg");
  });

  it.each(["nota", "kwitansi", "surat-jalan"] as const)("menghasilkan PDF %s yang valid", async (kind) => {
    const bytes = await renderDocument(kind, shipment, { name: "UD Contoh", phone: null, address: null });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });
});
