import { defineConfig } from "@playwright/test";

const baseURL = process.env.BASE_URL || "http://localhost:3000";
const isLocal = new URL(baseURL).hostname === "localhost";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    viewport: { width: 1280, height: 900 },
  },
  webServer: isLocal
    ? {
        command: "npm start",
        url: baseURL,
        reuseExistingServer: true,
      }
    : undefined,
});
