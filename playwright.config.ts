import { defineConfig, devices } from "@playwright/test";

// 本机无法稳定下载 Playwright Chromium 时退回到系统 Edge；CI 使用自带 Chromium。
const channel =
  process.env.PLAYWRIGHT_CHANNEL ??
  (process.platform === "win32" && !process.env.CI ? "msedge" : undefined);

// 避开 Windows 的 Hyper-V 动态排除端口段；8000 在常见开发端口之外。
const port = Number(process.env.E2E_PORT ?? 8000);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `npm run dev:renderer -- --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel,
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
