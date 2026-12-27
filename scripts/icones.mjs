// Redessine les icônes PNG à partir de public/icons/icone.svg : node scripts/icones.mjs
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
const folder = new URL("../public/icons/", import.meta.url);
const svg = await readFile(new URL("icone.svg", folder), "utf8");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
});
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${svg}`);
  await page.screenshot({ path: new URL(`icone-${size}.png`, folder).pathname });
}
await browser.close();
