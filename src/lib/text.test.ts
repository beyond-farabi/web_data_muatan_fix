import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone, whatsappLink } from "./phone";
import { renderTemplate, type TemplateValues } from "./reminder";
import { terbilang, terbilangRupiah } from "./terbilang";
import { availableMonths, summarizeByOwner } from "./report";
import type { ShipmentDTO } from "./shipments";

describe("nomor HP", () => {
  it.each([
    ["0812-3456-7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["812 3456 7890", "6281234567890"],
  ])("%s -> %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it("menolak yang bukan nomor", () => {
    expect(normalizePhone("halo")).toBeNull();
  });

  it("menampilkan kembali dalam format lokal", () => {
    expect(formatPhone("6281234567890")).toBe("0812-3456-7890");
  });

  it("menyandikan teks pesan di tautan wa.me", () => {
    expect(whatsappLink("Halo Pak, sisa Rp 5.000", "628123")).toBe(
      "https://wa.me/628123?text=Halo%20Pak%2C%20sisa%20Rp%205.000",
    );
  });
});

describe("template pesan", () => {
  const values = { pemilik: "Pak Ahmad", sisa: "Rp 1.250.000" } as TemplateValues;

  it("mengganti penanda yang dikenal", () => {
    expect(renderTemplate("Halo {pemilik}, sisa {sisa}.", values)).toBe("Halo Pak Ahmad, sisa Rp 1.250.000.");
  });

  it("membiarkan penanda salah ketik supaya terlihat", () => {
    expect(renderTemplate("Halo {pemlik}", values)).toBe("Halo {pemlik}");
  });
});

describe("terbilang", () => {
  it.each([
    [0, "nol"],
    [11, "sebelas"],
    [115, "seratus lima belas"],
    [1_000, "seribu"],
    [1_250_000, "satu juta dua ratus lima puluh ribu"],
    [2_000_000_000, "dua miliar"],
  ])("%i", (n, expected) => {
    expect(terbilang(n)).toBe(expected);
  });

  it("diawali huruf besar dan diakhiri rupiah", () => {
    expect(terbilangRupiah(3_500_000)).toBe("Tiga juta lima ratus ribu rupiah");
  });
});

describe("rekap", () => {
  const make = (owner: string, date: string, paid: number): ShipmentDTO => ({
    id: owner + date,
    title: "x",
    shipmentDate: `${date}T00:00:00.000Z`,
    itemName: "x",
    quantity: 1,
    pricePerUnit: 1_000,
    driver: "x",
    owner,
    ownerPhone: null,
    dueDate: null,
    deliveredAt: null,
    payments: paid ? [{ id: "p", amount: paid, paidOn: `${date}T00:00:00.000Z`, note: null }] : [],
  });

  it("menggabungkan pemilik yang sama walau beda huruf besar-kecil", () => {
    const rows = summarizeByOwner([make("Toko Amin", "2026-12-01", 0), make("toko amin ", "2026-12-02", 400)], "2026-12-30");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ count: 2, billed: 2_000, paid: 400, remaining: 1_600 });
  });

  it("daftar bulan urut dari yang terbaru", () => {
    expect(availableMonths([make("a", "2026-11-03", 0), make("b", "2026-12-01", 0)])).toEqual(["2026-12", "2026-11"]);
  });
});
