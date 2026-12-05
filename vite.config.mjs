import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import devApi from "./scripts/dev-api.mjs";

export default defineConfig({
  plugins: [react(), devApi()],
  server: {
    port: 3000,
  },
  test: {
    environment: "jsdom",
    exclude: ["e2e/**", "a11y/**", "node_modules/**"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.jsx", "api/**/*.mjs"],
      exclude: ["src/**/*.test.jsx", "src/index.jsx"],
      reporter: ["text", "lcov"],
    },
    setupFiles: "./src/setupTests.js",
  },
});
