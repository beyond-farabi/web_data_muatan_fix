// Data contoh untuk development. Jalankan: npm run db:seed
// Membuat akun demo@papanmuatan.test (sandi: demo12345) beserta beberapa catatan.
// Aman dijalankan berulang: catatan lama milik akun demo dihapus dulu.

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "demo@papanmuatan.test" },
    update: {},
    create: {
      email: "demo@papanmuatan.test",
      name: "Akun Demo",
      passwordHash: await bcrypt.hash("demo12345", 12),
    },
  });

  await prisma.shipment.deleteMany({ where: { userId: user.id } });

  const now = new Date();
  // `paid`: daftar pembayaran (DP, cicilan) dalam rupiah. Total = quantity x pricePerUnit.
  const samples = [
    { title: "Kirim ke Praya", shipmentDate: daysAgo(0), itemName: "Besi beton 10 mm", quantity: 120, pricePerUnit: 65_000, driver: "Pak Hendra", owner: "CV Ratna", ownerPhone: "6281234567890", dueDate: daysAgo(-14), paid: [2_000_000] },
    { title: "Toko Amin, Gerung", shipmentDate: daysAgo(0), itemName: "Cat tembok 25 kg", quantity: 6, pricePerUnit: 124_000, driver: "Bagus", owner: "Toko Amin", paid: [744_000] },
    { title: "Proyek SD Kediri", shipmentDate: daysAgo(12), itemName: "Bata merah", quantity: 2000, pricePerUnit: 700, driver: "Yusuf", owner: "Pak Lalu Salim", dueDate: daysAgo(3), deliveredAt: now, paid: [500_000] },
    { title: "Gudang Ampenan", shipmentDate: daysAgo(15), itemName: "Semen Tiga Roda 50 kg", quantity: 40, pricePerUnit: 55_000, driver: "Pak Hendra", owner: "CV Ratna", deliveredAt: now, paid: [1_000_000, 1_200_000] },
    { title: "Rumah Bu Sari", shipmentDate: daysAgo(20), itemName: "Pasir urug (truk)", quantity: 3, pricePerUnit: 325_000, driver: "Yusuf", owner: "Bu Sari", dueDate: daysAgo(6), paid: [] },
    { title: "Kirim ke Mataram", shipmentDate: daysAgo(35), itemName: "Keramik 40x40", quantity: 35, pricePerUnit: 58_000, driver: "Bagus", owner: "Toko Sinar Jaya", deliveredAt: now, paid: [2_030_000] },
  ];

  for (const { paid, ...data } of samples) {
    await prisma.shipment.create({
      data: {
        ...data,
        userId: user.id,
        payments: { create: paid.map((amount, i) => ({ amount, paidOn: daysAgo(paid.length - 1 - i), note: i === 0 && paid.length > 1 ? "DP" : null })) },
      },
    });
  }

  console.log("Seed selesai. Masuk dengan demo@papanmuatan.test / demo12345");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
