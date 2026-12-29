import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Dibaca dari .env. Saat CI (tanpa database) cukup diisi nilai palsu,
    // karena `prisma generate` tidak menghubungi database.
    url: process.env.DATABASE_URL ?? "",
  },
});
