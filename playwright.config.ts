import { defineConfig, devices } from "@playwright/test";

const isCi = Boolean(process.env.CI);
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const webUrl = "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: isCi ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 12_000 },
  reporter: isCi ? "github" : "list",
  use: {
    baseURL: webUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: isCi ? "npm start" : "npm run dev",
      cwd: "../travel-planner-api",
      url: `${apiUrl}/health`,
      reuseExistingServer: !isCi,
      timeout: 120_000,
      env: {
        ...process.env,
        PORT: "4000",
        HOST: "0.0.0.0",
        FRONTEND_URL: webUrl,
        CORS_ORIGINS: webUrl,
        AUTH_ATTEMPT_MAX_PER_MINUTE: "100",
      },
    },
    {
      command: isCi ? "npm start" : "npm run dev",
      url: `${webUrl}/login`,
      reuseExistingServer: !isCi,
      timeout: 120_000,
      env: {
        ...process.env,
        PORT: "3000",
        NEXT_PUBLIC_API_URL: apiUrl,
      },
    },
  ],
});
