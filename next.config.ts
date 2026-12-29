import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `cacheComponents` dan `partialPrefetching` (bawaan create-next-app) sengaja dimatikan.
  // Semua halaman di sini bergantung pada cookie login, jadi memang harus dirender
  // ulang setiap request. Model cache itu bisa dipelajari nanti, satu konsep sekali.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
