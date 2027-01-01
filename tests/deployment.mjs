// Integration check for the built Docker image. No real credentials are used.
import assert from "node:assert/strict";
import { answerActivity } from "./lib/activities.js";
import { giveAnswer, muteVoice } from "./lib/foundation.js";
import { spawnSync } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  stat,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { chromium } from "@playwright/test";
import { existsSync } from "node:fs";
import { missions } from "../src/data.js";
import { dailyMission } from "../src/daily.js";
import { needsResponse } from "../src/responses.js";
import { totalStars } from "../src/progress.js";

const root = resolve(import.meta.dirname, "..");
const project = `taha-check-${randomBytes(4).toString("hex")}`;
const network = `${project}-proxy`;
const temp = await mkdtemp(join(tmpdir(), "taha-deployment-"));
const password = randomBytes(24).toString("base64url");
let started = false;
let networkCreated = false;
let browser;
function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    timeout: 300000,
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} ${args[0]} failed: ${result.stderr}`);
  return result.stdout.trim();
}
let composeArgs;
try {
  // Exercise the same credential-creation script the Mac owner will run.
  await mkdir(join(temp, "deploy"));
  const accessScript = join(temp, "deploy/create-access.sh");
  await writeFile(
    accessScript,
    await readFile(join(root, "deploy/create-access.sh")),
  );
  const output = run("bash", [accessScript], {
    input: `${password}\n${password}\n`,
  });
  assert.ok(!output.includes(password));
  const databaseSecret = join(temp, "deploy/secrets/database-password");
  await writeFile(databaseSecret, randomBytes(32).toString("hex"), {
    mode: 0o600,
  });
  const usersFile = join(temp, "deploy/secrets/access-users.caddy");
  const users = await readFile(usersFile, "utf8");
  assert.match(users, /^parent \$2[aby]\$/);
  assert.ok(!users.includes(password));
  assert.equal((await stat(usersFile)).mode & 0o777, 0o600);
  const repeat = spawnSync("bash", [accessScript], { encoding: "utf8" });
  assert.equal(repeat.status, 1);
  assert.equal(await readFile(usersFile, "utf8"), users);
  console.log(
    "✓ Credential script creates a private bcrypt file and preserves existing access.",
  );

  const missing = spawnSync(
    "docker",
    [
      "run",
      "--rm",
      "--entrypoint",
      "caddy",
      "taha-explorateurs:local",
      "validate",
      "--config",
      "/etc/caddy/Caddyfile",
    ],
    { encoding: "utf8" },
  );
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /access_users|access.users/);
  console.log("✓ Missing access configuration fails closed.");

  const freePort = async () => {
    const server = createServer();
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const { port } = server.address();
    await new Promise((resolve) => server.close(resolve));
    return port;
  };
  const port = await freePort();
  const tvPort = await freePort();
  const publicPort = await freePort();
  const override = join(temp, "compose.override.json");
  await writeFile(
    override,
    JSON.stringify({
      secrets: {
        access_users: { file: usersFile },
        database_password: { file: databaseSecret },
      },
    }),
  );
  composeArgs = [
    "compose",
    "--project-name",
    project,
    "-f",
    join(root, "compose.yaml"),
    "-f",
    join(root, "deploy/compose.proxy.yaml"),
    "-f",
    override,
  ];
  process.env.TAHA_PORT = String(port);
  process.env.TAHA_TV_PORT = String(tvPort);
  process.env.TAHA_TV_ADRESSE = `http://192.0.2.1:${tvPort}`;
  process.env.TAHA_TV_CLE = "cle-de-test";
  process.env.TAHA_TV_PUBLIC_PORT = String(publicPort);
  process.env.TAHA_PROXY_NETWORK = network;
  run("docker", ["network", "create", network]);
  networkCreated = true;
  started = true;
  try {
    run("docker", [
      ...composeArgs,
      "up",
      "-d",
      "--no-build",
      "--wait",
      "--wait-timeout",
      "90",
    ]);
  } catch (error) {
    console.error(run("docker", [...composeArgs, "logs", "--tail", "30"]));
    const failedContainer = run("docker", [
      ...composeArgs,
      "ps",
      "--quiet",
      "taha-app",
    ]);
    if (failedContainer)
      console.error(
        run("docker", [
          "inspect",
          "--format",
          "{{json .State.Health.Log}}",
          failedContainer,
        ]),
      );
    throw error;
  }
  const base = `http://127.0.0.1:${port}`;
  const auth = `Basic ${Buffer.from(`parent:${password}`).toString("base64")}`;
  let response = await fetch(base);
  assert.equal(response.status, 401);
  assert.match(response.headers.get("www-authenticate"), /Basic/);
  assert.equal(
    (
      await fetch(base, {
        headers: { Authorization: "Basic cGFyZW50OmluY29ycmVjdA==" },
      })
    ).status,
    401,
  );
  assert.equal((await fetch(`${base}/healthz`)).status, 200);
  // Seuls le nom et l'icône de l'appli sont lisibles sans mot de passe.
  response = await fetch(`${base}/manifest.webmanifest`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /manifest\+json/);
  assert.equal((await fetch(`${base}/icons/icone-192.png`)).status, 200);
  assert.equal((await fetch(`${base}/sw.js`)).status, 401);
  response = await fetch(base, { headers: { Authorization: auth } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-cache");
  assert.match(
    response.headers.get("content-security-policy"),
    /script-src 'self'/,
  );
  const html = await response.text();
  const asset = html.match(/src="(\/assets\/[^\"]+\.js)"/)[1];
  assert.equal((await fetch(`${base}${asset}`)).status, 401);
  const bundle = await fetch(`${base}${asset}`, {
    headers: { Authorization: auth },
  });
  assert.equal(bundle.status, 200);
  assert.match(bundle.headers.get("cache-control"), /immutable/);
  const binding = run("docker", [...composeArgs, "port", "taha-app", "8080"]);
  assert.match(binding, /^127\.0\.0\.1:/);
  const healthyFromProxy = run("docker", [
    "run",
    "--rm",
    "--network",
    network,
    "-e",
    "NO_PROXY=taha-explorateurs",
    "-e",
    "no_proxy=taha-explorateurs",
    "--entrypoint",
    "wget",
    "caddy:2.10.2-alpine",
    "-Y",
    "off",
    "-T",
    "3",
    "-q",
    "-O",
    "-",
    "http://taha-explorateurs:8080/healthz",
  ]);
  assert.equal(JSON.parse(healthyFromProxy).status, "ok");
  console.log(
    "✓ Compose is healthy; loopback binding and proxy-network alias work.",
  );
  console.log(
    "✓ Anonymous and incorrect access are refused; HTML and assets require authentication.",
  );

  const executablePath =
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
  const api = async (path, method = "GET", data) => {
    const response = await fetch(`${base}/api/${path}`, {
      method,
      headers: {
        Authorization: auth,
        // Les conteneurs redémarrent pendant ce test : ne pas réutiliser une connexion fermée.
        Connection: "close",
        ...(data ? { "Content-Type": "application/json" } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    return { status: response.status, body: await response.json() };
  };
  assert.equal((await fetch(`${base}/api/progress`)).status, 401);
  const initial = (await api("progress")).body;
  const makeAttempt = (m) => ({
    id: crypto.randomUUID(),
    missionId: m.id,
    date: new Date().toISOString(),
    answers: m.questions.map((q) => q.answer),
  });
  const simultaneous = [makeAttempt(missions[0]), makeAttempt(missions[1])];
  const added = await Promise.all(
    simultaneous.map((attempt) => api("attempts", "POST", { attempt })),
  );
  assert.ok(added.every((r) => r.status === 200));
  const merged = (await api("progress")).body;
  assert.equal(merged.progress.attempts.length, 2);
  const duplicate = await api("attempts", "POST", { attempt: simultaneous[0] });
  assert.equal(duplicate.body.revision, merged.revision);
  const conflict = await api("progress", "PUT", {
    progress: initial.progress,
    expectedRevision: initial.revision,
  });
  assert.equal(conflict.status, 409);
  assert.equal((await api("progress")).body.progress.attempts.length, 2);
  assert.equal(
    (await api("attempts", "POST", { attempt: { id: "bad" } })).status,
    400,
  );
  const csrf = await fetch(`${base}/api/profile`, {
    method: "PATCH",
    headers: {
      Authorization: auth,
      "Content-Type": "application/json",
      Origin: "https://elsewhere.invalid",
    },
    body: JSON.stringify({ name: "Wrong" }),
  });
  assert.equal(csrf.status, 403);
  await api("progress", "PUT", {
    progress: initial.progress,
    expectedRevision: merged.revision,
  });
  console.log(
    "✓ PostgreSQL preserves concurrent sessions, deduplicates retries and rejects stale imports.",
  );

  // L'écran télé : sans mot de passe, il montre la partie et rien d'autre.
  const tvBase = `http://127.0.0.1:${tvPort}`;
  assert.match(run("docker", [...composeArgs, "port", "taha-app", "8081"]), /^127\.0\.0\.1:/);
  assert.match(await (await fetch(tvBase)).text(), /<div id="tele">/);
  for (const path of ["/index.html", "/sw.js", "/api/progress", "/api/health", "/api/tele/x", "/api/../api/progress"])
    assert.equal((await fetch(tvBase + path)).status, 404, path);
  // La porte Internet : la même page, mais rien ne répond sans la clé, même en imitant l'autre porte.
  const publicBase = `http://127.0.0.1:${publicPort}`;
  assert.match(run("docker", [...composeArgs, "port", "taha-app", "8082"]), /^127\.0\.0\.1:/);
  for (const path of ["/index.html", "/sw.js", "/api/progress", "/api/health", "/api/tele", "/api/tele?ecran&cle=faux"])
    assert.equal((await fetch(publicBase + path, { headers: { "X-Taha-Porte": "maison" } })).status, 404, path);
  const partie = { players: ["Taha", "Enzo"], themes: ["observer"], level: 1, length: 6 };
  const start = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a: "commencer", partie }) };
  assert.equal((await fetch(`${tvBase}/api/tele`, start)).status, 404);
  assert.equal((await fetch(`${publicBase}/api/tele?cle=cle-de-test`, start)).status, 404);
  assert.equal((await fetch(`${base}/api/tele`, start)).status, 401);
  assert.equal((await fetch(`${base}/tele`)).status, 401);
  assert.equal((await api("tele", "POST", { a: "commencer", partie: {} })).status, 400);
  assert.equal((await api("tele", "POST", { a: "terminer" })).body.adresse, `http://192.0.2.1:${tvPort}/`);

  browser = await chromium.launch({ executablePath, headless: true });
  const tvPage = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const tvErrors = [];
  tvPage.on("pageerror", (error) => tvErrors.push(error.message));
  tvPage.on("console", (m) => m.type() === "error" && tvErrors.push(m.text()));
  const away = await (await browser.newContext()).newPage();
  await away.goto(`${publicBase}/?cle=cle-de-test`);
  await away.getByText("Un adulte ouvre l’appli").waitFor();
  await away.context().close();
  await tvPage.goto(tvBase);
  await tvPage.getByText("La partie va bientôt commencer").waitFor();
  const begun = (await api("tele", "POST", { a: "commencer", partie })).body;
  assert.equal(begun.tvs, 1);
  await tvPage.getByText("Défi 1 / 6").waitFor({ timeout: 5000 });
  const { step, question } = begun.game;
  await api("tele", "POST", { a: "reponse", step, value: question.hands.target });
  await tvPage.locator(".tv-chosen").waitFor({ timeout: 5000 });
  await api("tele", "POST", { a: "terminer" });
  await tvPage.getByText("La partie va bientôt commencer").waitFor({ timeout: 5000 });
  const remote = await (await browser.newContext({ httpCredentials: { username: "parent", password } })).newPage();
  await remote.goto(base);
  await remote.getByRole("button", { name: "Jouer ensemble sur la télé" }).click();
  await remote.getByText("Un écran est prêt.").waitFor();
  await remote.context().close();
  await tvPage.context().close();
  assert.deepEqual(tvErrors, []);
  console.log("✓ The TV port follows the group game live, without a password, and cannot read the notebook or change the game.");

  const context = await browser.newContext({
    httpCredentials: { username: "parent", password },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base);
  await page
    .getByRole("button", { name: "Espace parent", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Parcours précédents (parent)", exact: true })
    .click();
  await page.getByRole("heading", { name: "Bonjour Taha" }).waitFor();
  await page.getByRole("button", { name: "C’est parti !" }).click();
  for (const [index, question] of missions[0].questions.entries()) {
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: `${String.fromCharCode(65 + question.answer)} ${question.options[question.answer]}`,
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: index === 3 ? "Voir mon trésor" : "Question suivante",
        exact: true,
      })
      .click();
  }
  await page.getByRole("button", { name: "Mission accomplie" }).click();
  await page.reload();
  await page
    .getByRole("button", { name: "3 étoiles, voir mes récompenses" })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "✓ Authenticated browser completes a mission and retains progress after reload.",
  );
  const secondContext = await browser.newContext({
    httpCredentials: { username: "parent", password },
    viewport: { width: 768, height: 1024 },
  });
  const secondPage = await secondContext.newPage();
  await secondPage.goto(base);
  await secondPage
    .getByRole("button", { name: "Espace parent", exact: true })
    .click();
  await secondPage
    .getByRole("button", { name: "Parcours précédents (parent)", exact: true })
    .click();
  await secondPage
    .getByRole("button", { name: "3 étoiles, voir mes récompenses" })
    .waitFor();
  await page.getByRole("button", { name: "C’est parti !" }).click();
  for (const [index, question] of missions[1].questions.entries()) {
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: `${String.fromCharCode(65 + question.answer)} ${question.options[question.answer]}`,
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: index === 3 ? "Voir mon trésor" : "Question suivante",
        exact: true,
      })
      .click();
  }
  await page.getByRole("button", { name: "Mission accomplie" }).click();
  await secondPage
    .getByRole("button", { name: "6 étoiles, voir mes récompenses" })
    .waitFor({ timeout: 22000 });
  const dailyResults = await Promise.all([
    api("daily", "POST", {}),
    api("daily", "POST", {}),
  ]);
  assert.deepEqual(dailyResults[0].body.plan, dailyResults[1].body.plan);
  const plan = dailyResults[0].body.plan;
  assert.equal((await api("progress")).body.progress.dailyPlans.length, 1);
  const qs = dailyMission(plan).questions;
  const written = qs.findIndex((q) => q.mode === "input");
  assert.ok(written >= 0);
  const forgedResponses = qs.map((q) =>
    needsResponse(q)
      ? q.mode === "creative"
        ? "Un robot sur la lune."
        : q.options[q.answer]
      : null,
  );
  forgedResponses[written] = "999";
  const forged = {
    id: crypto.randomUUID(),
    missionId: "daily-v1",
    date: new Date().toISOString(),
    day: plan.day,
    round: plan.round,
    questionIds: plan.questionIds,
    answers: qs.map((q) => q.answer),
    responses: forgedResponses,
  };
  assert.equal(
    (await api("attempts", "POST", { attempt: forged })).status,
    400,
  );

  await page.getByRole("button", { name: "Jouer ma séance du jour" }).click();
  for (const [index, q] of dailyMission(plan).questions.entries()) {
    await answerActivity(page.getByRole("dialog"), q);
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: index === 7 ? "Voir mon trésor" : "Question suivante",
        exact: true,
      })
      .click();
  }
  await page.getByRole("button", { name: "Mission accomplie" }).click();
  await secondPage
    .getByRole("button", { name: "9 étoiles, voir mes récompenses" })
    .waitFor({ timeout: 22000 });
  const bonus = await api("daily", "POST", { extra: true });
  assert.equal(bonus.status, 200);
  assert.equal(bonus.body.plan.round, 1);
  assert.notDeepEqual(bonus.body.plan.questionIds, plan.questionIds);
  console.log(
    "✓ Daily plans are shared, visual sessions save to PostgreSQL and bonus adventures use other questions.",
  );

  let bonusPlan = bonus.body.plan;
  let savedCreative = false;
  for (let i = 0; i < 3; i++) {
    const questions = dailyMission(bonusPlan).questions;
    const attempt = {
      id: crypto.randomUUID(),
      missionId: "daily-v1",
      date: new Date().toISOString(),
      day: bonusPlan.day,
      round: bonusPlan.round,
      questionIds: bonusPlan.questionIds,
      answers: questions.map((q) => q.answer),
      responses: questions.map((q) =>
        needsResponse(q)
          ? q.mode === "creative"
            ? "Le robot dessine la lune."
            : q.options[q.answer]
          : null,
      ),
    };
    assert.equal((await api("attempts", "POST", { attempt })).status, 200);
    if (questions.some((q) => q.mode === "creative")) {
      savedCreative = true;
      break;
    }
    bonusPlan = (await api("daily", "POST", { extra: true })).body.plan;
  }
  assert.equal(savedCreative, true);
  console.log(
    "✓ Written responses are checked server-side; invented phrases persist without an automatic language grade.",
  );
  const simple = await api("atelier", "POST", { theme: "compter" });
  assert.equal(simple.status, 200);
  assert.equal(simple.body.plan.round, 200);
  const simpleQuestion = dailyMission(simple.body.plan).questions[0];
  const childContext = await browser.newContext({
    httpCredentials: { username: "parent", password },
  });
  const childPage = await childContext.newPage();
  await muteVoice(childPage);
  await childPage.goto(base);
  await childPage.getByRole("button", { name: /L’île des Nombres/ }).click();
  await giveAnswer(childPage.getByRole("dialog"), simpleQuestion);
  await childPage.getByText(/^Tu gagnes \d briques !$/).waitFor();
  await childPage
    .getByRole("button", { name: "Faire une pause", exact: true })
    .click();
  await childPage.reload();
  await childPage.getByRole("button", { name: /L’île des Nombres/ }).click();
  await childPage.getByLabel("Étape 2 sur 6").waitFor();
  const afterSimple = (await api("progress")).body.progress;
  const manipulation = afterSimple.attempts.find(
    (a) => a.questionIds?.length === 1,
  );
  assert.ok(manipulation);
  assert.deepEqual(JSON.parse(manipulation.responses[0]), {
    value: simpleQuestion.hands.target,
    tries: 0,
    helped: false,
  });
  const built = { construction: { day: simple.body.plan.day, object: "fusee" } };
  assert.equal((await api("constructions", "POST", built)).status, 200);
  assert.deepEqual((await api("constructions", "POST", built)).body.progress.constructions, [built.construction]);
  assert.equal((await api("constructions", "POST", { construction: { day: "hier", object: "fusee" } })).status, 400);
  assert.equal((await api("daily", "POST", { extra: true })).status, 200);
  assert.ok(
    (await api("progress")).body.progress.dailyPlans.some(
      (p) => p.round === 200,
    ),
  );
  assert.equal(
    (await api("learning-level", "PATCH", { level: 3 })).status,
    200,
  );
  const letters = await api("atelier", "POST", { theme: "lettres" });
  assert.equal(letters.body.plan.round, 202);
  assert.equal(
    dailyMission(letters.body.plan).questions[0].hands.kind,
    "match",
  );
  await childContext.close();
  console.log(
    "✓ Simple workshops save independently in PostgreSQL, coexist with previous plans and retain the parent’s selected level.",
  );
  const beforeRestart = (await api("progress")).body.progress;
  run("docker", [...composeArgs, "down", "--remove-orphans"]);
  run("docker", [
    ...composeArgs,
    "up",
    "-d",
    "--no-build",
    "--wait",
    "--wait-timeout",
    "90",
  ]);
  assert.deepEqual((await api("progress")).body.progress, beforeRestart);
  await secondPage.reload();
  await secondPage
    .getByRole("button", {
      name: `${totalStars(beforeRestart.attempts)} étoiles, voir mes récompenses`,
    })
    .waitFor();
  console.log(
    "✓ A separate device sees shared progress; recreating all containers preserves the PostgreSQL volume.",
  );
  const dump = spawnSync(
    "docker",
    [
      ...composeArgs,
      "exec",
      "-T",
      "taha-db",
      "pg_dump",
      "-U",
      "taha",
      "-d",
      "taha",
      "-Fc",
    ],
    { cwd: root, maxBuffer: 32 * 1024 * 1024 },
  );
  assert.equal(dump.status, 0);
  run("docker", [
    ...composeArgs,
    "exec",
    "-T",
    "taha-db",
    "createdb",
    "-U",
    "taha",
    "taha_restore",
  ]);
  run(
    "docker",
    [
      ...composeArgs,
      "exec",
      "-T",
      "taha-db",
      "pg_restore",
      "-U",
      "taha",
      "-d",
      "taha_restore",
      "--exit-on-error",
    ],
    { input: dump.stdout },
  );
  const restored = run("docker", [
    ...composeArgs,
    "exec",
    "-T",
    "taha-db",
    "psql",
    "-U",
    "taha",
    "-d",
    "taha_restore",
    "-Atc",
    "SELECT document FROM carnet WHERE id=1",
  ]);
  assert.deepEqual(JSON.parse(restored), beforeRestart);
  console.log(
    "✓ A PostgreSQL dump restores the same progress into a separate database.",
  );
} finally {
  await browser?.close();
  if (started)
    run("docker", [...composeArgs, "down", "--remove-orphans", "--volumes"]);
  if (networkCreated) run("docker", ["network", "rm", network]);
  await rm(temp, { recursive: true, force: true });
}
