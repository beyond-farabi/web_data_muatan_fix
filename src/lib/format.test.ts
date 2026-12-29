import { describe, expect, it } from "vitest";
import { formatRupiah, formatShipmentDate, parseDateInput, toDateInputValue } from "./format";
import { totalOf } from "./shipments";

describe("formatRupiah", () => {
  it("memakai titik sebagai pemisah ribuan, tanpa desimal", () => {
    expect(formatRupiah(7_800_000)).toBe("Rp 7.800.000");
  });
});

describe("tanggal pengiriman", () => {
  it("bolak-balik input -> Date -> input tidak bergeser sehari", () => {
    const date = parseDateInput("2026-12-28");
    expect(toDateInputValue(date.toISOString())).toBe("2026-12-28");
  });

  it("menampilkan hari dan tanggal dalam bahasa Indonesia", () => {
    expect(formatShipmentDate("2026-12-28T00:00:00.000Z")).toBe("Senin, 28 Des 2026");
  });
});

describe("totalOf", () => {
  it("dihitung dari jumlah x harga satuan", () => {
    expect(totalOf({ quantity: 120, pricePerUnit: 65_000 })).toBe(7_800_000);
  });
});
