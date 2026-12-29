import { describe, expect, it } from "vitest";
import { shipmentInput, shipmentUpdate, toFieldErrors } from "./validation";

const valid = {
  title: "Kirim ke Praya",
  shipmentDate: "2026-12-28",
  itemName: "Besi beton",
  quantity: "120",
  pricePerUnit: "65000",
  driver: "Pak Hendra",
  owner: "CV Ratna",
};

describe("shipmentInput", () => {
  it("menerima data yang benar dan mengubah teks angka jadi number", () => {
    const result = shipmentInput.parse(valid);
    expect(result.quantity).toBe(120);
    expect(result.pricePerUnit).toBe(65000);
  });

  it("membuang spasi di awal dan akhir teks", () => {
    expect(shipmentInput.parse({ ...valid, title: "  Praya  " }).title).toBe("Praya");
  });

  it("menolak data jahat dari luar form", () => {
    const result = shipmentInput.safeParse({
      ...valid,
      quantity: -50,
      pricePerUnit: -1000,
      driver: "   ",
      owner: 123,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(toFieldErrors(result.error)).sort()).toEqual(
        ["driver", "owner", "pricePerUnit", "quantity"].sort(),
      );
    }
  });

  it.each([
    ["kosong", ""],
    ["huruf", "abc"],
    ["desimal", "2.5"],
    ["nol", "0"],
  ])("menolak jumlah %s", (_label, quantity) => {
    expect(shipmentInput.safeParse({ ...valid, quantity }).success).toBe(false);
  });

  it("menolak tanggal yang tidak ada", () => {
    expect(shipmentInput.safeParse({ ...valid, shipmentDate: "2026-13-45" }).success).toBe(false);
  });
});

describe("shipmentUpdate", () => {
  it("boleh hanya mengirim satu saklar status", () => {
    expect(shipmentUpdate.parse({ paid: true })).toEqual({ paid: true });
  });

  it("tetap memvalidasi kolom yang ikut dikirim", () => {
    expect(shipmentUpdate.safeParse({ quantity: "-1" }).success).toBe(false);
  });
});
