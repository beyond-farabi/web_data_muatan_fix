import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Prisma CLI (migrate, studio) memakai koneksi LANGSUNG ke database.
    // Di Neon, DATABASE_URL untuk aplikasi biasanya lewat pooler (banyak koneksi
    // pendek dari serverless), sedangkan migrasi butuh koneksi langsung: DIRECT_URL.
    // Di laptop cukup DATABASE_URL saja.
    // Saat CI (tanpa database) cukup nilai palsu, karena `prisma generate` tidak menghubungi database.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
