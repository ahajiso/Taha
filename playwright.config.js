import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
export default defineConfig({
  timeout: 60000,
  testDir: "./tests/browser",
  use: {
    baseURL: "http://127.0.0.1:5186",
    headless: true,
    launchOptions: { executablePath },
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5186 --strictPort",
    url: "http://127.0.0.1:5186",
    reuseExistingServer: false,
  },
  // tele.spec.js ouvre lui-même un écran de télé et un téléphone : une seule taille suffit.
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 1100 } } },
    { name: "tablet", testIgnore: /tele\.spec/, use: { viewport: { width: 768, height: 1024 } } },
    {
      name: "mobile",
      testIgnore: /tele\.spec/,
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
