import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Paket "server-only" sengaja melempar error bila diimpor di luar server Next.js.
      // Di dalam tes kita memang di "server", jadi diganti modul kosong.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
});
