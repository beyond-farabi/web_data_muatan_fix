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
  const samples = [
      { title: "Kirim ke Praya", shipmentDate: daysAgo(0), itemName: "Besi beton 10 mm", quantity: 120, pricePerUnit: 65_000, driver: "Pak Hendra", owner: "CV Ratna" },
      { title: "Toko Amin, Gerung", shipmentDate: daysAgo(0), itemName: "Cat tembok 25 kg", quantity: 6, pricePerUnit: 124_000, driver: "Bagus", owner: "Toko Amin" },
      { title: "Proyek SD Kediri", shipmentDate: daysAgo(1), itemName: "Bata merah", quantity: 2000, pricePerUnit: 700, driver: "Yusuf", owner: "Pak Lalu Salim", deliveredAt: now },
      { title: "Gudang Ampenan", shipmentDate: daysAgo(2), itemName: "Semen Tiga Roda 50 kg", quantity: 40, pricePerUnit: 55_000, driver: "Pak Hendra", owner: "CV Ratna", deliveredAt: now, paidAt: now },
      { title: "Rumah Bu Sari", shipmentDate: daysAgo(3), itemName: "Pasir urug (truk)", quantity: 3, pricePerUnit: 325_000, driver: "Yusuf", owner: "Bu Sari", paidAt: now },
      { title: "Kirim ke Mataram", shipmentDate: daysAgo(5), itemName: "Keramik 40x40", quantity: 35, pricePerUnit: 58_000, driver: "Bagus", owner: "Toko Sinar Jaya", deliveredAt: now, paidAt: now },
  ];

  await prisma.shipment.createMany({
    data: samples.map((s) => ({ ...s, userId: user.id })),
  });

  console.log("Seed selesai. Masuk dengan demo@papanmuatan.test / demo12345");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
