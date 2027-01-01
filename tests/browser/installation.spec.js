// L'appli compilée, son installation et son fonctionnement quand le Mac ne répond plus.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { test, expect } from "@playwright/test";
import { createJourneyPlan, journeyThemePlan } from "../../src/foundations.js";
import { dayKey } from "../../src/daily.js";
import { voiceFile } from "../../src/voix.js";

const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json",
};
let dist, server, base, mode, seen;
test.beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), "taha-dist-"));
  execFileSync("node", ["node_modules/vite/bin/vite.js", "build", "--outDir", dist, "--emptyOutDir", "--logLevel", "error"]);
});
test.afterAll(() => rmSync(dist, { recursive: true, force: true }));
test.beforeEach(async () => {
  mode = "open";
  seen = [];
  const full = createJourneyPlan(dayKey(), 1, []);
  const progress = { version: 1, name: "Taha", attempts: [], dailyPlans: [full] };
  server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    seen.push(req.url);
    if (mode === "down") return req.socket.destroy();
    if (mode === "locked") return res.writeHead(401).end("Mot de passe requis");
    if (path.startsWith("/api/")) {
      const theme = path === "/api/atelier" ? { plan: journeyThemePlan(full, "compter") } : {};
      return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ progress, revision: 1, ...theme }));
    }
    try {
      const file = path === "/" ? "/index.html" : normalize(path);
      const body = readFileSync(join(dist, file));
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "text/plain" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://localhost:${server.address().port}/`;
});
test.afterEach(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});
async function openInstalled(page) {
  await page.goto(base);
  await page.locator(".gentle-home").waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
}

test("the browser finds everything it needs to install the app", async ({ page }) => {
  await openInstalled(page);
  const cdp = await page.context().newCDPSession(page);
  const manifest = await cdp.send("Page.getAppManifest");
  expect(manifest.errors).toEqual([]);
  expect(JSON.parse(manifest.data).display).toBe("standalone");
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  // Playwright ouvre toujours une fenêtre privée, seul motif de refus accepté ici.
  expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== "in-incognito")).toEqual([]);
});

test("the app opens and speaks from the device when the server is down", async ({ page }) => {
  await openInstalled(page);
  const name = voiceFile("Bravo, explorateur !");
  await page.evaluate((n) => fetch(`/voix/${n}.mp3`).then((r) => r.arrayBuffer()), name);
  mode = "down";
  await page.reload();
  await expect(page.getByText("Le carnet se reconnecte.")).toBeVisible({ timeout: 20000 });
  await page.locator(".island-card").first().click();
  await expect(page.locator(".gentle-session")).toBeVisible();
  const part = await page.evaluate(async (n) => {
    const r = await fetch(`/voix/${n}.mp3`, { headers: { Range: "bytes=0-1" } });
    return { status: r.status, size: (await r.arrayBuffer()).byteLength, range: r.headers.get("content-range") };
  }, name);
  expect(part.status).toBe(206);
  expect(part.size).toBe(2);
  expect(part.range).toMatch(/^bytes 0-1\/\d+$/);
  const copied = await page.evaluate(async () => {
    const urls = [];
    for (const key of await caches.keys())
      for (const request of await (await caches.open(key)).keys()) urls.push(request.url);
    return urls;
  });
  expect(copied.filter((url) => url.includes("/api/"))).toEqual([]);
});

test("a new day can be played without the server, then joins the carnet", async ({ page }) => {
  await openInstalled(page);
  await page.route("**/api/**", (route) => route.abort());
  await page.clock.setFixedTime(new Date(Date.now() + 86400000));
  await page.reload();
  await page.getByRole("button", { name: "Gagner des briques" }).click();
  await expect(page.locator(".gentle-session")).toBeVisible();
  const day = await page.evaluate(() => {
    const plans = JSON.parse(localStorage.getItem("taha-server-cache-v1")).dailyPlans;
    return { count: plans.length, steps: plans.at(-1).questionIds.length };
  });
  expect(day).toEqual({ count: 2, steps: 24 });
});

test("an error stays in sight wherever the child has scrolled", async ({ page }) => {
  await openInstalled(page);
  await page.route("**/api/atelier", (route) => route.fulfill({ status: 400, json: { error: "Essaie encore." } }));
  await page.locator(".island-card").first().click();
  await expect(page.locator(".home-toast")).toHaveText("Essaie encore.");
  await expect(page.locator(".home-toast")).toBeInViewport();
});

test("the password page is requested by the browser itself, not by the offline copy", async ({ page }) => {
  await openInstalled(page);
  mode = "locked";
  seen = [];
  await page.goto(base);
  expect(page.url()).toBe(`${base}?connexion`);
  expect(seen).toContain("/?connexion");
  mode = "open";
  await page.reload();
  await page.locator(".gentle-home").waitFor();
  expect(page.url()).toBe(base);
});

test("the parent area explains the installation", async ({ page }) => {
  await openInstalled(page);
  await page.getByRole("button", { name: "Espace parent", exact: true }).click();
  await expect(page.getByRole("heading", { name: "L’appli sur le téléphone" })).toBeVisible();
});
