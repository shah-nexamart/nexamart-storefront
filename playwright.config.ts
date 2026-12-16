import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: process.env.SHOP_URL || "http://localhost:3000",
    channel: process.env.BROWSER_CHANNEL || undefined,
  },
});
