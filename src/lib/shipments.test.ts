import { describe, expect, it } from "vitest";
import { daysLate, isOverdue, paidOf, paymentStatus, remainingOf } from "./shipments";

const base = { quantity: 10, pricePerUnit: 100_000, dueDate: "2027-01-05T00:00:00.000Z" };
const pay = (...amounts: number[]) => amounts.map((amount) => ({ amount }));

describe("status pembayaran", () => {
  it("belum bayar, dicicil, lunas", () => {
    expect(paymentStatus({ ...base, payments: [] })).toBe("unpaid");
    expect(paymentStatus({ ...base, payments: pay(300_000) })).toBe("partial");
    expect(paymentStatus({ ...base, payments: pay(300_000, 700_000) })).toBe("paid");
  });

  it("sisa tagihan dihitung dari semua cicilan", () => {
    const s = { ...base, payments: pay(250_000, 250_000) };
    expect(paidOf(s)).toBe(500_000);
    expect(remainingOf(s)).toBe(500_000);
  });

  it("sisa tidak pernah negatif walau total diubah jadi lebih kecil", () => {
    expect(remainingOf({ ...base, quantity: 1, payments: pay(500_000) })).toBe(0);
  });
});

describe("jatuh tempo", () => {
  it("terlambat hanya bila tanggal lewat DAN masih ada sisa", () => {
    expect(isOverdue({ ...base, payments: [] }, "2027-01-06")).toBe(true);
    expect(isOverdue({ ...base, payments: [] }, "2027-01-05")).toBe(false); // hari H belum terlambat
    expect(isOverdue({ ...base, payments: pay(1_000_000) }, "2027-02-01")).toBe(false);
    expect(isOverdue({ ...base, dueDate: null, payments: [] }, "2030-01-01")).toBe(false);
  });

  it("menghitung jumlah hari terlambat", () => {
    expect(daysLate(base.dueDate, "2027-01-08")).toBe(3);
  });
});
