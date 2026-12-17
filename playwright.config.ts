import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3210",
    channel: process.env.PW_CHANNEL || "chrome",
    viewport: { width: 1376, height: 900 },
  },
});
