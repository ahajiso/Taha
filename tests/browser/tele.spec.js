// Une partie à plusieurs : le téléphone de l'adulte et la télé, reliés par le vrai serveur de jeu.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { test, expect } from "@playwright/test";
import { createTele } from "../../server/tele.js";
import { OBJECTS, freeSlots, misfit } from "../../src/constructions.js";
import { groupQuestions, rightAnswer } from "../../src/groupe.js";
import { muteVoice } from "../lib/foundation.js";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".woff2": "font/woff2" };
let dist, server, base, tele;
test.beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), "taha-tele-"));
  execFileSync("node", ["node_modules/vite/bin/vite.js", "build", "--outDir", dist, "--emptyOutDir", "--logLevel", "error"]);
});
test.afterAll(() => rmSync(dist, { recursive: true, force: true }));
test.beforeEach(async () => {
  tele = createTele("http://192.168.1.20:8788");
  server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const json = (body) => res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    if (url.pathname === "/api/tele") {
      if (req.method === "GET") return tele.follow(req, res, url.searchParams.has("ecran"));
      let body = "";
      for await (const chunk of req) body += chunk;
      return json(tele.act(JSON.parse(body)));
    }
    if (url.pathname.startsWith("/api/")) return json({ progress: { version: 1, name: "Taha", attempts: [] }, revision: 1 });
    try {
      const path = { "/": "/index.html", "/tele": "/tele.html" }[url.pathname] || normalize(url.pathname);
      const body = readFileSync(join(dist, path));
      res.writeHead(200, { "Content-Type": TYPES[extname(path)] || "text/plain" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://localhost:${server.address().port}`;
});
test.afterEach(async () => {
  tele.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});
async function openBoth(browser) {
  const errors = [];
  const open = async (viewport, path) => {
    const context = await browser.newContext({ viewport, serviceWorkers: "block" });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await muteVoice(page);
    await page.goto(base + path);
    return page;
  };
  const tv = await open({ width: 1280, height: 720 }, "/tele");
  const phone = await open({ width: 390, height: 844 }, "/");
  await expect(tv.getByText("La partie va bientôt commencer")).toBeVisible();
  await phone.getByRole("button", { name: "Jouer ensemble sur la télé" }).click();
  return { tv, phone, errors };
}
const current = async (phone) => {
  const prompt = (await phone.locator(".remote h1").innerText()).replaceAll("\u00a0", " ");
  return { prompt, game: tele.act({}).game };
};
async function enter(phone, h, answer) {
  const button = (name) => phone.getByRole("button", { name, exact: true });
  if (h.kind === "match") await phone.locator(".rc-choices button").nth(h.choices.findIndex((c) => c.value === answer)).click();
  else if (h.kind === "bricks") for (const i of answer) await phone.locator(".brick-box button").nth(i).click();
  else if (h.kind === "paint") for (const name of answer) await button(`Peinture ${name}`).click();
  else if (h.kind === "clap") await phone.locator(".rc-counts button").nth(Number(answer) - 1).click();
  else if (h.kind === "beads") for (let i = 1; i <= Number(answer); i++) await button(`Poser une bille ${i}`).click();
  else if (h.kind === "tens") {
    for (let i = 0; i < Math.floor(answer / 10); i++) await button("➕ Une barre de dix").click();
    for (let i = 0; i < answer % 10; i++) await button("➕ Une brique").click();
  } else for (const d of answer) await button(`Chiffre ${d}`).click();
}

test("a whole game is played from the phone and followed on the TV", async ({ browser }) => {
  const { tv, phone, errors } = await openBoth(browser);
  await expect(phone.getByText("Un écran est prêt.")).toBeVisible();
  await phone.getByLabel("Ajouter un prénom").fill("Léa");
  await phone.getByRole("button", { name: "Ajouter", exact: true }).click();
  await phone.getByRole("button", { name: "6 défis" }).click();
  await phone.getByRole("button", { name: "une fusée" }).click();
  await phone.getByRole("button", { name: "Commencer la partie" }).click();
  await expect(tv.getByText("À toi de jouer, Taha\u00a0!")).toBeVisible();
  for (let n = 1; n <= 6; n++) {
    await expect(tv.getByText(`Défi ${n} / 6`)).toBeVisible();
    await expect(phone.getByText(`Défi ${n} / 6`)).toBeVisible();
    const { prompt, game } = await current(phone);
    expect((await tv.locator(".tv-main h1").innerText()).replaceAll("\u00a0", " ")).toBe(prompt);
    const h = game.question.hands;
    await enter(phone, h, rightAnswer(h));
    await phone.getByRole("button", { name: "Valider la réponse" }).click();
    await expect(tv.locator(".tv-cheer")).toBeVisible();
    await phone.getByRole("button", { name: n === 6 ? "Construire ensemble" : "Défi suivant" }).click();
  }
  // La construction : une brique chacun, posée sur le téléphone et suivie à la télé.
  const total = OBJECTS.fusee.pieces.length;
  const team = ["Taha", "Enzo", "Idriss", "Léa"];
  const first = team.indexOf(tele.act({}).game.player);
  for (let n = 0; n < total; n++) {
    const player = team[(first + n) % team.length];
    await expect(phone.getByText(`C’est à ${player}`)).toBeVisible();
    await expect(tv.getByText(`À toi de jouer, ${player}\u00a0!`)).toBeVisible();
    await expect(tv.locator(".tv-building .lego-placed")).toHaveCount(n);
    await phone.locator(".build-tray .lego").first().click();
    await expect(tv.locator(".tv-taken")).toHaveCount(1);
    const { chosen, placed } = tele.act({}).game;
    const slot = freeSlots(OBJECTS.fusee, new Set(placed)).findIndex((s) => !misfit(OBJECTS.fusee, chosen, s));
    await phone.locator(".lego-slot").nth(slot).click();
  }
  await expect(tv.getByText("Vous avez construit une fusée")).toBeVisible();
  await phone.getByRole("button", { name: "Faire une autre partie" }).click();
  await expect(tv.getByText("La partie va bientôt commencer")).toBeVisible();
  await expect(phone.getByRole("button", { name: "Léa" })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("the children's answer shows before it is checked, and a mistake can be corrected", async ({ browser }) => {
  const { tv, phone } = await openBoth(browser);
  for (const name of ["L’île des Nombres", "L’île des Sons", "L’atelier des Couleurs"]) await phone.getByRole("button", { name }).click();
  await phone.getByRole("button", { name: "Commencer la partie" }).click();
  await expect(tv.locator(".tv-choice")).toHaveCount(3);
  const h = tele.act({}).game.question.hands;
  const wrong = h.choices.find((c) => c.value !== h.target).value;
  await enter(phone, h, wrong);
  await expect(tv.locator(".tv-chosen")).toHaveAttribute("aria-label", wrong);
  await expect(tv.locator(".tv-cheer, .tv-right")).toHaveCount(0);
  await phone.getByRole("button", { name: "Valider la réponse" }).click();
  await expect(tv.locator(".tv-wrong")).toBeVisible();
  await expect(phone.getByRole("alert")).toBeVisible();
  await expect(phone.getByRole("button", { name: "Valider la réponse" })).toBeDisabled();
  await enter(phone, h, h.target);
  await phone.getByRole("button", { name: "Valider la réponse" }).click();
  await expect(tv.locator(".tv-right")).toHaveAttribute("aria-label", h.target);
});

test("quick taps all reach the TV, and both screens recover the game after a reload", async ({ browser }) => {
  const { tv, phone } = await openBoth(browser);
  for (const name of ["La forêt du Monde", "L’île des Sons", "L’atelier des Couleurs"]) await phone.getByRole("button", { name }).click();
  await phone.getByRole("button", { name: "Commencer la partie" }).click();
  await expect(tv.getByText("Défi 1 / 10")).toBeVisible();
  for (let i = 0; i < 40 && tele.act({}).game.question.hands.kind !== "number"; i++) {
    const { step } = tele.act({}).game;
    await phone.getByRole("button", { name: "Autre question" }).click();
    await expect.poll(() => tele.act({}).game.step).toBe(step + 1);
  }
  await expect(phone.locator(".number-pad")).toBeVisible();
  await phone.evaluate(() => {
    document.querySelector('[aria-label="Chiffre 1"]').click();
    requestAnimationFrame(() => document.querySelector('[aria-label="Chiffre 9"]').click());
  });
  await expect(tv.locator(".tv-number")).toHaveText("19");
  await tv.reload();
  await expect(tv.locator(".tv-number")).toHaveText("19");
  await phone.reload();
  await phone.getByRole("button", { name: "Jouer ensemble sur la télé" }).click();
  await expect(phone.locator(".number-answer")).toHaveText("19");
  await tv.close();
  await expect(phone.getByText("Télé absente")).toBeVisible();
});

test("the game is sent to a Chromecast from the setup screen", async ({ browser }) => {
  // Un écran déjà ouvert ailleurs, par exemple un onglet oublié, ne cache pas l'envoi.
  const { phone } = await openBoth(browser);
  await expect(phone.getByText("Un écran est prêt.")).toBeVisible();
  // Une fausse télé : le script de Google est remplacé par un récepteur qui note le message reçu.
  await phone.route("https://www.gstatic.com/**", (route) => route.fulfill({
    contentType: "text/javascript",
    body: `window.chrome.cast = { ApiConfig: class {}, SessionRequest: class { constructor(id) { window.receiver = id; } }, AutoJoinPolicy: {},
      initialize: (config, ok) => ok(),
      requestSession: (ok, ko) => window.refuse ? ko({ code: window.refuse }) : ok({ sendMessage: (channel, message, done) => { window.sent = message; done(); } }) };
      window.__onGCastApiAvailable(true);`,
  }));
  await phone.evaluate(() => { window.chrome ??= {}; window.refuse = "receiver_unavailable"; });
  const button = phone.getByRole("button", { name: "Envoyer à la télé" });
  await button.click();
  await expect(phone.getByText("Aucune télé Chromecast")).toBeVisible();
  await phone.evaluate(() => { window.refuse = "cancel"; });
  await button.click();
  await expect(phone.getByText("Aucune télé Chromecast")).toHaveCount(0);
  await expect(button).toBeEnabled();
  await phone.evaluate(() => { window.refuse = ""; });
  await button.click();
  await expect(phone.getByText("Envoyé.")).toBeVisible();
  expect(await phone.evaluate(() => window.sent)).toMatchObject({ url: "http://192.168.1.20:8788/", force: true });
  const [screen] = await Promise.all([phone.waitForEvent("popup"), phone.getByRole("button", { name: "Ouvrir sur l’écran branché" }).click()]);
  await expect(screen.getByText("La partie va bientôt commencer")).toBeVisible();
  await expect(phone.getByText("2 écrans sont prêts.")).toBeVisible();
  await phone.getByRole("button", { name: "Commencer la partie" }).click();
  await phone.getByRole("button", { name: "Envoyer à la télé" }).click();
  await phone.locator(".rc-tv").getByRole("button", { name: "Envoyer à la télé" }).click();
  await expect(phone.getByText("Envoyé.")).toBeVisible();
});

test("the game fills the TV, whatever page size the TV announces", async ({ browser }) => {
  // Android TV et Google TV : 960 × 540 en double densité, avec un affichage de type mobile.
  for (const [width, height, deviceScaleFactor, isMobile] of [[960, 540, 2, true], [960, 540, 4, true], [1280, 720, 1, false], [1280, 720, 1.5, true], [1920, 1080, 1, true], [1920, 1080, 1, false]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile, serviceWorkers: "block" });
    const page = await context.newPage();
    await muteVoice(page);
    await page.goto(`${base}/tele`);
    await expect(page.getByText("La partie va bientôt commencer")).toBeVisible();
    expect(await page.evaluate(() => {
      const r = document.querySelector(".tv-stage").getBoundingClientRect();
      return [r.left, r.top, r.width, r.height, innerWidth, innerHeight].map(Math.round);
    }), `${width} × ${height}`).toEqual([0, 0, width, height, width, height]);
    await context.close();
  }
});

test("every construction fits on the TV and on the phone", async ({ browser }) => {
  const { tv, phone } = await openBoth(browser);
  const bad = [];
  for (const object of Object.keys(OBJECTS)) {
    const { game } = tele.act({ a: "commencer", partie: { players: ["Taha", "Enzo"], themes: ["compter"], level: 1, length: 6, object } });
    for (let step = game.step; tele.act({}).game.phase !== "construire"; step = tele.act({}).game.step) {
      tele.act({ a: "montrer", step });
      if (tele.act({}).game.index === 5) {
        await expect(tv.locator(".tv-site")).toContainText(`${OBJECTS[object].pieces.length} / ${OBJECTS[object].pieces.length}`);
        if (await tv.evaluate(() => document.querySelector(".tv-site").scrollHeight > document.querySelector(".tv-site").clientHeight + 1)) bad.push(`${object} boîte`);
      }
      tele.act({ a: "suivant", step });
    }
    await expect(tv.locator(".tv-building")).toBeVisible();
    await expect(phone.locator(".rc-build")).toBeVisible();
    if (await tv.evaluate(() => {
      const body = document.querySelector(".tv-body"), box = (s) => document.querySelector(s).getBoundingClientRect();
      return body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1 || box(".tv-foot").bottom > 721 || box(".build-board").top < box(".tv-turn").bottom;
    })) bad.push(object);
    if (await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.querySelector(".build-tray").getBoundingClientRect().bottom > innerHeight)) bad.push(`${object} téléphone`);
    if (object === "girafe") {
      await phone.locator(".build-tray .lego").first().click();
      await expect(tv.locator(".tv-taken")).toHaveCount(1);
      if (process.env.SHOTS) for (const [n, p] of [["tv", tv], ["tel", phone]]) await p.screenshot({ path: `/tmp/b-${n}.png` });
    }
  }
  expect(bad).toEqual([]);
});

test("every question fits on the TV screen, with many players", async ({ browser }) => {
  test.setTimeout(120000);
  const { tv, phone } = await openBoth(browser);
  await phone.evaluate((partie) => fetch("/api/tele", { method: "POST", body: JSON.stringify({ a: "commencer", partie }) }),
    { players: ["Taha", "Enzo", "Idriss", "Maximilienne", "Jean-Baptiste", "Sarah", "Lou", "Ava"], themes: ["compter"], level: 1, length: 10, object: "girafe" });
  await expect(tv.locator(".tv-main")).toBeVisible();
  const { game } = tele.act({});
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" });
  const page = await context.newPage();
  await muteVoice(page);
  // Un flux factice : chaque question est affichée à son tour, avec son indice.
  await page.addInitScript(() => { window.EventSource = class { constructor() { window.stream = this; this.readyState = 1; } close() {} }; });
  await page.goto(`${base}/tele`);
  await page.waitForFunction(() => window.stream?.onmessage);
  const bad = await page.evaluate(async ([game, list]) => {
    const out = [];
    let step = 100;
    for (const q of list) {
      window.stream.onmessage({ data: JSON.stringify({ tvs: 1, game: { ...game, step: step++, question: q, answer: q.right, hint: true } }) });
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      const body = document.querySelector(".tv-body"), box = (s) => document.querySelector(s).getBoundingClientRect();
      const last = [...document.querySelectorAll(".tv-team > span")].pop().getBoundingClientRect();
      if (body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1 || box(".tv-foot").bottom > 721 || last.right > box(".tv-step").left) out.push(q.id);
    }
    return out;
  }, [game, groupQuestions.map((q) => ({ id: q.id, prompt: q.prompt, hands: q.hands, right: rightAnswer(q.hands) }))]);
  expect(bad).toEqual([]);
});
