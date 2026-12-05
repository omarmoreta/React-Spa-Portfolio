import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import purgeCss from "@fullhuman/postcss-purgecss";
import devApi from "./scripts/dev-api.mjs";

export default defineConfig(({ command }) => ({
  plugins: [react(), devApi()],
  css: {
    postcss: {
      // Drop unused Bootstrap CSS from production builds. react-bootstrap's own sources are
      // scanned so classes it adds at runtime (collapse, show, active, ...) are kept.
      plugins:
        command === "build"
          ? [
              (purgeCss.default ?? purgeCss)({
                content: [
                  "./index.html",
                  "./src/**/*.jsx",
                  "./node_modules/react-bootstrap/esm/**/*.js",
                ],
                // Class names react-bootstrap composes at runtime (e.g. `navbar-expand-${expand}`)
                safelist: [
                  /^(collaps|show$|fade$|active$|disabled$|offcanvas)/,
                  /^(navbar|nav-|btn|card|container|row|col|spinner|bg-|text-|border|visually-hidden)/,
                ],
              }),
            ]
          : [],
    },
  },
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
}));
