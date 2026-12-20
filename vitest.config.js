import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Osobna konfiguracja testów: pluginy Base44/Cloudflare z vite.config.js
// nie biorą udziału w testach jednostkowych. Alias "@" odwzorowuje jsconfig.json.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.js"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
    },
  },
});
