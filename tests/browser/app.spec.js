import { createJourneyPlan, foundationQuestions, journeyThemePlan } from "../../src/foundations.js";
import { answerActivity } from "../lib/activities.js";
import { giveAnswer, muteVoice, wrongAnswer } from "../lib/foundation.js";
import { voiceFile } from "../../src/voix.js";
import { test, expect } from "@playwright/test";
import { missions } from "../../src/data.js";
import { createDailyPlan, dayKey, dailyMission } from "../../src/daily.js";
// Isolated API model for interface tests; the real PostgreSQL API is exercised by test:deployment.
test.beforeEach(async ({ page }) => {
  let progress = { version: 1, name: "Taha", attempts: [] };
  let revision = 0;
  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const body = req.postDataJSON();
    let status = 200;
    let plan;
    if (req.method() === "POST" && path === "/api/daily") {
      const day = dayKey();
      const plans = progress.dailyPlans || [];
      const round = body.extra
        ? Math.max(
            0,
            ...plans.filter((p) => p.day === day).map((p) => p.round),
          ) + 1
        : 0;
      plan = createDailyPlan(progress, day, round);
      if (!plans.some((p) => p.day === day && p.round === round)) {
        progress.dailyPlans = [...plans, plan];
        revision++;
      }
    }
    if (req.method() === "POST" && path === "/api/attempts") {
      if (!progress.attempts.some((a) => a.id === body.attempt.id)) {
        progress.attempts.push(body.attempt);
        revision++;
      }
    }
    if (req.method() === "POST" && path === "/api/atelier") {
      const full = createJourneyPlan(dayKey(), progress.foundationLevel || 1, progress.attempts);
      if (
        !progress.dailyPlans?.some(
          (p) => p.day === full.day && p.round === full.round,
        )
      ) {
        progress.dailyPlans = [...(progress.dailyPlans || []), full];
        revision++;
      }
      plan = journeyThemePlan(full, body.theme);
    }
    if (req.method() === "POST" && path === "/api/constructions") {
      progress.constructions = [...(progress.constructions || []), body.construction];
      revision++;
    }
    if (req.method() === "PATCH" && path === "/api/learning-level") {
      progress.foundationLevel = body.level;
      revision++;
    }
    if (req.method() === "PATCH" && path === "/api/profile") {
      progress = { ...progress, ...body };
      revision++;
    }
    if (req.method() === "PUT") {
      if (body.expectedRevision !== revision) status = 409;
      else {
        progress = body.progress;
        revision++;
      }
    }
    await route.fulfill({
      status,
      json:
        status === 409
          ? { error: "Le carnet a changé." }
          : { progress, revision, ...(plan ? { plan } : {}) },
    });
  });
});
async function openPrevious(page) {
  await page.locator(".gentle-home").waitFor();
  await page
    .getByRole("button", { name: "Espace parent", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Parcours précédents (parent)", exact: true })
    .click();
  await page.locator(".app-shell").waitFor();
}
async function navigate(page, name) {
  await page.locator(".app-shell").waitFor();
  if (
    (await page.getByRole("button", { name: "Ouvrir le menu" }).isVisible()) &&
    !(await page.locator(".sidebar.open").count())
  ) {
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  }
  await page
    .getByRole("navigation")
    .getByRole("button", { name, exact: true })
    .click();
}
test("complete a mission, persist progress, replay without duplicate stars, and export", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await openPrevious(page);
  await expect(
    page.getByRole("heading", { name: "Bonjour Taha" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "C’est parti !" }).click();
  const dialog = page.getByRole("dialog");
  for (let i = 0; i < missions[0].questions.length; i++) {
    await expect(
      dialog.getByText(`Question ${i + 1} sur 4`, { exact: true }),
    ).toBeVisible();
    await dialog
      .getByRole("button", {
        name: `${String.fromCharCode(65 + missions[0].questions[i].answer)} ${missions[0].questions[i].options[missions[0].questions[i].answer]}`,
        exact: true,
      })
      .click();
    await expect(dialog.getByRole("status")).toContainText("Bien joué !");
    await dialog
      .getByRole("button", {
        name: i === 3 ? "Voir mon trésor" : "Question suivante",
      })
      .click();
  }
  await expect(
    dialog.getByText("Tu as trouvé 4 bonnes réponses sur 4.", { exact: false }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Mission accomplie" }).click();
  await expect(
    page.getByRole("button", { name: "3 étoiles, voir mes récompenses" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "3 étoiles, voir mes récompenses" }),
  ).toBeVisible();
  await navigate(page, "Mes matières");
  await page
    .getByRole("button", { name: "Rejouer : La chasse aux sons" })
    .click();
  for (let i = 0; i < 4; i++) {
    const q = missions[0].questions[i];
    await dialog
      .getByRole("button", {
        name: `${String.fromCharCode(65 + ((q.answer + 1) % q.options.length))} ${q.options[(q.answer + 1) % q.options.length]}`,
        exact: true,
      })
      .click();
    await expect(dialog.getByRole("status")).toContainText("Tu apprends");
    await dialog
      .getByRole("button", {
        name: i === 3 ? "Voir mon trésor" : "Question suivante",
      })
      .click();
  }
  await dialog.getByRole("button", { name: "Mission accomplie" }).click();
  await expect(
    page.getByRole("button", { name: "3 étoiles, voir mes récompenses" }),
  ).toBeVisible();
  if (await page.getByRole("button", { name: "Ouvrir le menu" }).isVisible())
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await page.getByRole("button", { name: "Espace parent" }).click();
  await expect(
    page.locator(".stat").filter({ hasText: "Sessions terminées" }),
  ).toContainText("2");
  await expect(page.getByText("Tout juste une fois")).toHaveCount(1);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter les progrès" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/explorateurs-taha.*json/);
  expect(errors).toEqual([]);
});
test("navigation, filters, profile editing, exit confirmation and responsive layout", async ({
  page,
}) => {
  await page.goto("/");
  await openPrevious(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", {
      name: "Mathématiques À toi de compter !",
      exact: false,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Le jardin des nombres" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "La chasse aux sons" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Commencer : Le jardin des nombres" })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Fermer", exact: true })
    .click();
  await expect(page.getByText("Faire une petite pause ?")).toBeVisible();
  await page.getByRole("button", { name: "Continuer à jouer" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Quitter la mission" }).click();
  await expect(
    page.getByRole("button", { name: "0 étoiles, voir mes récompenses" }),
  ).toBeVisible();
  await navigate(page, "Mon parcours");
  await expect(
    page.getByRole("heading", { name: "Mon carnet de CP" }),
  ).toBeVisible();
  await navigate(page, "Mes récompenses");
  await expect(page.getByText("À découvrir", { exact: true })).toHaveCount(4);
  if (await page.getByRole("button", { name: "Ouvrir le menu" }).isVisible())
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await page
    .getByRole("button", { name: "Modifier le prénom", exact: true })
    .click();
  await page.getByLabel("Ton prénom ou ton surnom").fill("Taha le curieux");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await navigate(page, "Mon tableau de bord");
  await expect(
    page.getByText("Bonjour Taha le curieux", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/dashboard-${test.info().project.name}.png`,
    fullPage: true,
    animations: "disabled",
  });
});
test("all ten missions can be completed and imported progress is validated", async ({
  page,
}) => {
  await page.goto("/");
  await openPrevious(page);
  await navigate(page, "Mes matières");
  for (const mission of missions) {
    await page
      .getByRole("button", {
        name: `Commencer : ${mission.title}`,
        exact: true,
      })
      .click();
    const dialog = page.getByRole("dialog");
    for (let i = 0; i < mission.questions.length; i++) {
      const q = mission.questions[i];
      await dialog
        .getByRole("button", {
          name: `${String.fromCharCode(65 + q.answer)} ${q.options[q.answer]}`,
          exact: true,
        })
        .click();
      await dialog
        .getByRole("button", {
          name: i === 3 ? "Voir mon trésor" : "Question suivante",
        })
        .click();
    }
    await dialog.getByRole("button", { name: "Mission accomplie" }).click();
  }
  await expect(
    page.getByRole("button", { name: "30 étoiles, voir mes récompenses" }),
  ).toBeVisible();
  await navigate(page, "Mes récompenses");
  await expect(page.getByText("Bravo, tu l’as gagné !")).toHaveCount(4);
  if (await page.getByRole("button", { name: "Ouvrir le menu" }).isVisible())
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await page.getByRole("button", { name: "Espace parent" }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":1}'),
  });
  await expect(page.locator(".toast")).toContainText(
    "pas une sauvegarde valide",
  );
  const backup = { version: 1, name: "Taha", attempts: [] };
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByRole("dialog")).toContainText(
    "remplacera le carnet partagé",
  );
  await page.getByRole("button", { name: "Charger ce carnet" }).click();
  await expect(
    page.getByRole("button", { name: "0 étoiles, voir mes récompenses" }),
  ).toBeVisible();
});
test("preserves unreadable stored progress instead of silently overwriting it", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("taha-explorateurs-v1", "unreadable-backup"),
  );
  await page.goto("/");
  await openPrevious(page);
  await expect(page.getByRole("alert")).toContainText("Elle a été préservée");
  await expect(
    page.getByRole("heading", { name: "Bonjour Taha" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("taha-explorateurs-v1")),
  ).toBe("unreadable-backup");
});
test("retries pending sessions after a server outage", async ({ page }) => {
  await page.route("**/api/attempts", (route) => route.abort("failed"));
  await page.goto("/");
  await openPrevious(page);
  await page.getByRole("button", { name: "C’est parti !" }).click();
  for (const [i, q] of missions[0].questions.entries()) {
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: `${String.fromCharCode(65 + q.answer)} ${q.options[q.answer]}`,
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: i === 3 ? "Voir mon trésor" : "Question suivante",
        exact: true,
      })
      .click();
  }
  await expect(page.getByRole("dialog").getByRole("status")).toContainText(
    "attendent",
  );
  await page.getByRole("button", { name: "Mission accomplie" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "attendent l’enregistrement",
  );
  await page.unroute("**/api/attempts");
  await page.getByRole("button", { name: "Réessayer", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "3 étoiles, voir mes récompenses" }),
  ).toBeVisible();
});
test("adds an old local carnet to the shared progress without replacement", async ({
  page,
}) => {
  await page.addInitScript(
    (data) =>
      localStorage.setItem("taha-explorateurs-v1", JSON.stringify(data)),
    {
      version: 1,
      name: "Taha",
      attempts: [
        {
          id: "legacy-session",
          missionId: "sons",
          date: new Date().toISOString(),
          answers: missions[0].questions.map((q) => q.answer),
        },
      ],
    },
  );
  await page.goto("/");
  await openPrevious(page);
  await page.getByRole("button", { name: "Récupérer mes progrès" }).click();
  await expect(
    page.getByRole("button", { name: "3 étoiles, voir mes récompenses" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Récupérer mes progrès" }),
  ).toHaveCount(0);
});
test("daily adventure is visual, saved, and offers a different bonus session", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await openPrevious(page);
  await page.getByRole("button", { name: "Jouer ma séance du jour" }).click();
  const dialog = page.getByRole("dialog");
  const plan = createDailyPlan(
    { version: 1, name: "Taha", attempts: [] },
    dayKey(),
  );
  for (const [i, q] of dailyMission(plan).questions.entries()) {
    await expect(
      dialog.locator(
        q.lesson
          ? ".lesson-card"
          : q.art?.type === "sharing"
            ? ".sharing-board"
            : ".learning-art",
      ),
    ).toBeVisible();
    await expect(
      dialog.getByText(`Question ${i + 1} sur 8`, { exact: true }),
    ).toBeVisible();
    if (await dialog.locator(".count-object:not(:disabled)").count()) {
      await dialog.locator(".count-object:not(:disabled)").first().click();
      await expect(dialog.locator(".count-object.counted")).toHaveCount(1);
    }
    await answerActivity(dialog, q);
    await dialog
      .getByRole("button", {
        name: i === 7 ? "Voir mon trésor" : "Question suivante",
        exact: true,
      })
      .click();
  }
  await expect(dialog.getByRole("status")).toContainText("enregistrés");
  await dialog.getByRole("button", { name: "Mission accomplie" }).click();
  await expect(
    page.getByText("Séance du jour accomplie", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "3 étoiles, voir mes récompenses" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Encore une petite aventure" })
    .click();
  await expect(
    dialog.getByRole("heading", { name: "Une aventure bonus", exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await dialog.getByRole("button", { name: "Quitter la mission" }).click();
  if (
    (await page.getByRole("button", { name: "Ouvrir le menu" }).isVisible()) &&
    !(await page.locator(".sidebar.open").count())
  )
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await page
    .getByRole("button", { name: "Espace parent", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "L’entraînement quotidien" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("science models and invented writing work as an illustrated lesson and a parent portfolio", async ({
  page,
}) => {
  const { workshopQuestions } = await import("../../src/workshops.js");
  const labs = [
    ...new Map(
      workshopQuestions
        .filter((q) => q.mode === "science")
        .map((q) => [q.lesson.lab, q]),
    ).values(),
  ];
  const creative = workshopQuestions.find((q) => q.mode === "creative");
  const order = workshopQuestions.find((q) => q.mode === "order");
  const questions = [...labs, creative, order];
  const plan = {
    day: dayKey(),
    round: 0,
    questionIds: questions.map((q) => q.id),
  };
  await page.route("**/api/daily", (route) =>
    route.fulfill({
      json: {
        plan,
        revision: 1,
        progress: {
          version: 1,
          name: "Taha",
          attempts: [],
          dailyPlans: [plan],
        },
      },
    }),
  );
  await page.goto("/");
  await openPrevious(page);
  await page.getByRole("button", { name: "Jouer ma séance du jour" }).click();
  const dialog = page.getByRole("dialog");
  for (const [i, q] of questions.entries()) {
    if (q.mode === "science") {
      await expect(dialog.locator(".lesson-text")).toContainText(q.lesson.text);
      await expect(dialog.locator(".answers")).toHaveCount(0);
      await dialog.locator(".lab-controls button").last().click();
      await expect(dialog.locator(".science-scene")).toHaveClass(/active/);
      await expect(dialog.locator(".lab-observation")).not.toBeEmpty();
    }
    await answerActivity(dialog, q);
    if (q.mode === "creative")
      await expect(dialog.getByRole("status")).toContainText("histoire");
    await dialog
      .getByRole("button", {
        name: i === 7 ? "Voir mon trésor" : "Question suivante",
        exact: true,
      })
      .click();
  }
  await expect(
    dialog.getByText("elle n’est pas notée", { exact: false }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Mission accomplie" }).click();
  if (await page.getByRole("button", { name: "Ouvrir le menu" }).isVisible())
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await page
    .getByRole("button", { name: "Espace parent", exact: true })
    .click();
  await expect(page.locator(".writing-entry blockquote")).toHaveText(
    "Le petit renard découvre une étoile.",
  );
  await expect(page.locator(".writing-entry")).toContainText(
    "à relire ensemble",
  );
});
test("a sharing problem lets a child distribute objects and type a numerical answer", async ({
  page,
}) => {
  const { workshopQuestions } = await import("../../src/workshops.js");
  const share = workshopQuestions.find((q) => q.art.type === "sharing");
  const questions = [
    share,
    ...workshopQuestions
      .filter((q) => q.mode === "input" && q.id !== share.id)
      .slice(0, 7),
  ];
  const plan = {
    day: dayKey(),
    round: 0,
    questionIds: questions.map((q) => q.id),
  };
  await page.route("**/api/daily", (route) =>
    route.fulfill({
      json: {
        plan,
        revision: 1,
        progress: {
          version: 1,
          name: "Taha",
          attempts: [],
          dailyPlans: [plan],
        },
      },
    }),
  );
  await page.goto("/");
  await openPrevious(page);
  await page.getByRole("button", { name: "Jouer ma séance du jour" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cerise 1", exact: true }).click();
  await dialog.locator(".sharing-baskets > button").nth(1).click();
  await dialog.getByRole("button", { name: "Cerise 2", exact: true }).click();
  await expect(dialog.locator(".sharing-baskets small").first()).toHaveText(
    "1 cerise(s)",
  );
  await expect(dialog.locator(".sharing-baskets small").nth(1)).toHaveText(
    "1 cerise(s)",
  );
  await dialog.getByLabel("Ta réponse", { exact: true }).fill("99");
  await dialog
    .getByRole("button", { name: "Vérifier ma réponse", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toContainText("Tu apprends");
  await expect(dialog.getByLabel("Ta réponse", { exact: true })).toBeDisabled();
});
const islandQuestions = (theme) =>
  dailyMission(journeyThemePlan(createJourneyPlan(dayKey()), theme)).questions;
const openIsland = (page, theme) =>
  page.locator(".gentle-choice").nth(["compter", "lettres", "observer", "couleurs"].indexOf(theme)).click();
for (const theme of ["compter", "lettres", "observer", "couleurs"])
  test(`the ${theme} island asks six questions, lets a child correct a mistake, and saves`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await muteVoice(page);
    const qs = islandQuestions(theme);
    await page.goto("/");
    await expect(page.locator(".gentle-choice")).toHaveCount(4);
    await openIsland(page, theme);
    const dialog = page.getByRole("dialog");
    for (const [i, q] of qs.entries()) {
      await expect(dialog.getByLabel(`Étape ${i + 1} sur 6`)).toBeVisible();
      await expect(dialog.getByRole("heading", { name: q.prompt, exact: true })).toBeVisible();
      if (i === 0) {
        await giveAnswer(dialog, q, wrongAnswer(q));
        await expect(dialog.locator(".self-check")).toBeVisible({ timeout: 8000 });
      }
      await giveAnswer(dialog, q);
      await expect(dialog.locator(".gentle-save")).toContainText("enregistré", { timeout: 8000 });
      if (i < 5) await dialog.getByRole("button", { name: "Étape suivante", exact: true }).click();
    }
    await expect(dialog.getByRole("heading", { name: "Tu as terminé ce parcours !" })).toBeVisible();
    await dialog.getByRole("button", { name: "Choisir un autre atelier" }).click();
    await expect(page.locator(".gentle-choice").filter({ hasText: "6 / 6" })).toHaveCount(1);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    expect(errors).toEqual([]);
  });
test("a journey resumes at the next step after a pause", async ({ page }) => {
  await muteVoice(page);
  const [first] = islandQuestions("compter");
  await page.goto("/");
  await openIsland(page, "compter");
  const dialog = page.getByRole("dialog");
  await giveAnswer(dialog, first);
  await dialog.getByRole("button", { name: "Faire une pause", exact: true }).click();
  await expect(page.locator(".gentle-choice").first()).toContainText("1 / 6");
  await page.reload();
  await openIsland(page, "compter");
  await expect(dialog.getByLabel("Étape 2 sur 6")).toBeVisible();
});
test("the question is read from a recording before any answer appears", async ({ page }) => {
  const clips = [];
  page.on("request", (r) => r.url().includes("/voix/") && clips.push(new URL(r.url()).pathname));
  // La lecture ne se termine jamais ici : les réponses doivent donc rester cachées.
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () { fetch(this.src); return Promise.resolve(); };
  });
  const [q] = islandQuestions("lettres");
  await page.goto("/");
  await openIsland(page, "lettres");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: q.prompt, exact: true })).toBeVisible();
  await expect.poll(() => clips).toContain(`/voix/${voiceFile(q.hands.sayPrompt || q.prompt)}.mp3`);
  await expect(dialog.locator(".answer-area")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Je suis prêt à répondre" }).click();
  await expect(dialog.locator(".answer-area")).toBeVisible();
});
test("the color lab starts with the base paints and lets the child discover the others", async ({ page }) => {
  await muteVoice(page);
  await page.goto("/");
  await page.getByRole("button", { name: /Le labo des couleurs/ }).click();
  const lab = page.getByRole("dialog");
  const paints = lab.locator(".paint-shelf button");
  const shot = (name) => page.screenshot({ path: `test-results/labo-${name}-${test.info().project.name}.png` });
  const mix = async (a, b, result) => {
    for (const name of [a, b]) await lab.getByRole("button", { name: `Peinture ${name}`, exact: true }).click();
    await lab.getByRole("button", { name: /Fais tourner/ }).click();
    await expect(lab.locator(".disc")).toBeInViewport({ ratio: 0.95 });
    await expect(lab.getByRole("status")).toHaveText(`${a} + ${b} = ${result}`, { timeout: 8000 });
  };
  await expect(paints).toHaveText(["rouge", "jaune", "bleu", "blanc", "noir"]);
  await expect(lab.locator(".paint-shelf .paint-hidden")).toHaveCount(3);
  await shot("1");
  await lab.getByRole("button", { name: "💡 Un indice" }).click();
  await expect(lab.locator(".answer-glow")).toHaveCount(2);
  await mix("bleu", "jaune", "vert");
  await expect(paints).toHaveCount(6);
  await mix("rouge", "jaune", "orange");
  await mix("bleu", "rouge", "violet");
  await expect(lab.locator(".lab-rule")).toContainText("trois couleurs de base");
  await expect(lab.getByRole("heading")).toContainText("Que fait le blanc");
  await mix("blanc", "rouge", "rose");
  await expect(lab.getByRole("group", { name: "Mes découvertes" })).toContainText("rose");
  await shot("2");
  expect(await lab.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // Les découvertes sont gardées, et on peut recommencer.
  await lab.getByRole("button", { name: "Fermer le labo" }).click();
  await page.getByRole("button", { name: /Le labo des couleurs/ }).click();
  await expect(paints).toHaveCount(8);
  await lab.getByRole("button", { name: /Tout recommencer/ }).click();
  await expect(paints).toHaveCount(5);
});
test("parent selects a shared level without automatic promotion", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Espace parent", exact: true })
    .click();
  await page.getByRole("button", { name: "Je poursuis", exact: false }).click();
  await page.reload();
  await page
    .getByRole("button", { name: "Espace parent", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Je poursuis", exact: false }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("math stories come with objects to touch, for every kind of visual", async ({ page }) => {
  await muteVoice(page);
  const ids = ["histoire-autobus-4-3", "histoire-ballons-7-3", "histoire-ecart-9-5", "histoire-manque-10-6", "partage-3-3", "poser-7", "poser-23"].map((id) => `base-v7-${id}`);
  const plan = { day: dayKey(), round: 200, questionIds: ids };
  await page.route("**/api/atelier", (route) =>
    route.fulfill({ json: { plan, revision: 1, progress: { version: 1, name: "Taha", attempts: [] } } }));
  await page.goto("/");
  await openIsland(page, "compter");
  const dialog = page.getByRole("dialog");
  for (const [i, q] of dailyMission(plan).questions.entries()) {
    const objects = dialog.locator("button.counter");
    if (q.hands.counters) {
      await expect(objects.first()).toBeVisible();
      const before = await objects.count();
      expect(before).toBeGreaterThan(0);
      await objects.first().click();
      if (q.hands.operation === "partage") await expect(objects).toHaveCount(before - 1);
      else await expect(objects.first()).toHaveAttribute("aria-pressed", "true");
    }
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    // La fenêtre reste entière à l’écran, quelle que soit la position de la page.
    expect((await dialog.boundingBox()).y).toBeGreaterThanOrEqual(0);
    await page.screenshot({ path: `test-results/visuel-${i}-${test.info().project.name}.png` });
    await giveAnswer(dialog, q);
    await expect(dialog.locator(".gentle-save")).toBeVisible();
    if (i < ids.length - 1) await dialog.getByRole("button", { name: "Étape suivante" }).click();
  }
});

test("challenges give bricks, and the full box is assembled into the object of the day", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await muteVoice(page);
  const { dayBoxes } = await import("../../src/constructions.js");
  const day = dayKey();
  const { object } = dayBoxes(day, 0)[0];
  const letters = islandQuestions("lettres");
  const attempts = [...islandQuestions("compter"), ...letters.slice(0, 5)].map((q, i) => ({
    id: `defi-${i}`, missionId: "daily-v1", date: new Date().toISOString(), day, round: 200, questionIds: [q.id], answers: [q.answer],
    responses: [JSON.stringify({ value: q.hands.target, tries: 0, helped: false })],
  }));
  const shot = (name, fullPage = false) => page.screenshot({ path: `test-results/objet-${name}-${test.info().project.name}.png`, fullPage });
  await page.goto("/");
  const today = page.getByRole("region", { name: "L’objet du jour" });
  await expect(today).toContainText("encore 12 défis");
  await page.evaluate((progress) => fetch("/api/progress", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expectedRevision: 0, progress }),
  }), { version: 1, name: "Taha", attempts });
  await page.reload();
  await expect(today).toContainText("encore 1 défi");
  await shot("accueil", true);
  // Le dernier défi remplit la boîte.
  await openIsland(page, "lettres");
  const dialog = page.getByRole("dialog");
  await giveAnswer(dialog, letters[5]);
  await expect(dialog.locator(".won-bricks .lego").first()).toBeVisible();
  await expect(dialog.locator(".won-bricks")).toContainText("pleine");
  await shot("briques");
  await dialog.getByRole("button", { name: /Construire/ }).click();
  const tray = dialog.locator(".build-tray .lego");
  const slots = dialog.locator(".lego-slot");
  const placed = dialog.locator(".lego-placed");
  await expect(placed).toHaveCount(0);
  const layers = [...new Set(object.pieces.map((p) => p.y))].map((y) => object.pieces.filter((p) => p.y === y));
  const names = { r: "rouge", b: "bleue", j: "jaune", v: "verte", g: "grise", n: "noire", o: "orange", w: "blanche" };
  let count = 0;
  for (const [n, layer] of layers.entries()) {
    if (n === Math.floor(layers.length / 2)) {
      await shot("montage");
      expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
      // Une pause garde les étages terminés.
      await dialog.getByRole("button", { name: "Fermer la construction" }).click();
      await today.getByRole("button", { name: "🧱 Construire maintenant" }).click();
      await expect(placed).toHaveCount(count);
    }
    const wrong = layer.find((p) => p.w !== layer[0].w || p.c !== layer[0].c);
    if (wrong) {
      await tray.and(dialog.getByRole("button", { name: `Brique ${names[layer[0].c]} de ${layer[0].w}`, exact: true })).first().click();
      await dialog.getByRole("button", { name: `Place de ${wrong.w}, colonne ${wrong.x + 1}`, exact: true }).click();
      await expect(dialog.getByRole("status")).toContainText(/trop|couleur/);
      await expect(placed).toHaveCount(count);
    }
    for (const [i, p] of layer.entries()) {
      const brick = tray.and(dialog.getByRole("button", { name: `Brique ${names[p.c]} de ${p.w}`, exact: true })).first();
      const slot = dialog.getByRole("button", { name: `Place de ${p.w}, colonne ${p.x + 1}`, exact: true });
      if (i === 0) {
        const from = await brick.boundingBox(), to = await slot.boundingBox();
        await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
        await page.mouse.up();
      } else {
        await brick.click();
        await slot.click();
      }
      await expect(placed).toHaveCount(++count);
    }
  }
  await expect(slots).toHaveCount(0);
  await expect(dialog.getByRole("heading")).toContainText("Tu as construit");
  await shot("fini");
  await dialog.getByRole("button", { name: "La ranger sur mon étagère" }).click();
  await expect(page.locator(".shelf .lego-board")).toHaveCount(1);
  await expect(today).toContainText("Encore un objet, si tu veux");
  await page.reload();
  await expect(page.locator(".shelf .lego-board")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("the parent chooses the names used in the stories", async ({ page }) => {
  await muteVoice(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Espace parent", exact: true }).click();
  const field = (label) => page.getByLabel(`Prénom : ${label}`);
  await field("L’enfant").fill("Noé");
  await field("Premier copain ou copine").fill("noé");
  await field("Second copain ou copine").fill("Lina");
  const save = page.getByRole("button", { name: "Enregistrer les prénoms" });
  await save.click();
  await expect(page.getByRole("alert")).toContainText("trois prénoms différents");
  await field("Premier copain ou copine").fill("Alice");
  await page.locator(".names-form fieldset").nth(1).getByLabel("elle").check();
  await page.locator(".names-form fieldset").nth(2).getByLabel("elle").check();
  await save.click();
  await expect(page.getByText("Les prénoms sont enregistrés.")).toBeVisible();
  await page.locator(".names-form").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/prenoms-parent-${test.info().project.name}.png` });
  await page.reload();
  await expect(page.locator(".gentle-welcome")).toContainText("Bonjour Noé");
  await expect(page.locator(".buddies small")).toHaveText(["Noé", "Alice", "Lina"]);
  await page.screenshot({ path: `test-results/prenoms-accueil-${test.info().project.name}.png` });
});

test("chosen names appear in the exercises, and the device voice reads those sentences", async ({ page }) => {
  await page.addInitScript(() => {
    window.spoken = [];
    window.speechSynthesis.speak = (u) => { window.spoken.push(u.text); setTimeout(() => u.onend?.()); };
  });
  const files = [];
  page.on("request", (r) => r.url().includes("/voix/") && files.push(r.url()));
  const ids = ["base-v7-partage-2-3", "base-v7-ecart-10-6", "base-v7-phrase-idriss-mange-un-croissant-et-taha-mange-du-raisin"];
  const known = ids.map((id) => foundationQuestions.find((q) => q.id.replace("histoire-", "") === id));
  const full = createJourneyPlan(dayKey(), 1, []);
  const progress = { version: 1, name: "Noé", friends: [{ name: "Alice", feminine: true }, { name: "Lina", feminine: true }], attempts: [] };
  for (const q of known) {
    const plan = { ...full, questionIds: [q.id] };
    await page.route("**/api/**", (route) => route.fulfill({ json: { progress, revision: 1, plan } }));
    await page.goto("/");
    await page.locator(".island-card").first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("h2")).not.toContainText(/Taha|Enzo|Idriss/);
    await expect.poll(() => page.evaluate(() => window.spoken[0])).toMatch(/Noé|Alice|Lina/);
    await page.screenshot({ path: `test-results/prenoms-${q.hands.format}-${q.hands.counters?.scene || "lire"}-${test.info().project.name}.png` });
    expect(files.filter((f) => f.includes(voiceFile(q.hands.sayPrompt || q.prompt)))).toEqual([]);
  }
});
