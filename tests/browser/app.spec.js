import { createJourneyPlan, journeyThemePlan } from "../../src/foundations.js";
import { answerActivity } from "../lib/activities.js";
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
      const full = createJourneyPlan(dayKey(), progress.foundationLevel || 1);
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
    if (req.method() === "PATCH" && path === "/api/learning-level") {
      progress.foundationLevel = body.level;
      revision++;
    }
    if (req.method() === "PATCH" && path === "/api/profile") {
      progress.name = body.name;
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
test("a six-step math journey saves every step and resumes after a pause", async ({
  page,
}) => {
  const { answerFoundation } = await import("../lib/activities.js");
  const plan = journeyThemePlan(createJourneyPlan(dayKey()), "compter");
  const qs = dailyMission(plan).questions;
  await page.goto("/");
  await expect(page.locator(".gentle-choice")).toHaveCount(3);
  await page.screenshot({
    path: `/tmp/taha-parcours-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.locator(".gentle-choice").first().click();
  let dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Étape 1 sur 6")).toBeVisible();
  await answerFoundation(dialog, qs[0]);
  await expect(dialog.getByRole("status")).toContainText("enregistré");
  await dialog
    .getByRole("button", { name: "Faire une pause", exact: true })
    .click();
  await expect(page.locator(".gentle-choice").first()).toContainText("1 / 6");
  await page.reload();
  await page.locator(".gentle-choice").first().click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Étape 2 sur 6")).toBeVisible();
  for (let i = 1; i < 6; i++) {
    await answerFoundation(dialog, qs[i]);
    if (i === 2)
      await page.screenshot({
        path: `/tmp/taha-probleme-${test.info().project.name}.png`,
        fullPage: true,
      });
    if (i < 5)
      await dialog
        .getByRole("button", { name: "Étape suivante", exact: true })
        .click();
  }
  await expect(
    dialog.getByRole("heading", { name: "Tu as terminé ce parcours !" }),
  ).toBeVisible();
  await dialog
    .getByRole("button", { name: "Choisir un autre atelier" })
    .click();
  await expect(page.locator(".gentle-choice").first()).toContainText("6 / 6");
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
});
test("reading journey includes syllables, building, reading and free tracing", async ({
  page,
}) => {
  const { answerFoundation } = await import("../lib/activities.js");
  const qs = dailyMission(
    journeyThemePlan(createJourneyPlan(dayKey()), "lettres"),
  ).questions;
  await page.goto("/");
  await page.locator(".gentle-choice").nth(1).click();
  const dialog = page.getByRole("dialog");
  for (let i = 0; i < 6; i++) {
    await answerFoundation(dialog, qs[i]);
    if (i < 5)
      await dialog.getByRole("button", { name: "Étape suivante" }).click();
  }
  await expect(
    dialog.getByText("Tu as terminé ce parcours !", { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByRole("status")).toContainText("enregistré");
});
test("discovery journey teaches before asking and lets a child correct a choice", async ({
  page,
}) => {
  const { answerFoundation } = await import("../lib/activities.js");
  const qs = dailyMission(
    journeyThemePlan(createJourneyPlan(dayKey()), "observer"),
  ).questions;
  await page.goto("/");
  await page.locator(".gentle-choice").nth(2).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".short-demo")).toHaveText(qs[0].hands.demo);
  await dialog.getByRole("button", { name: "Écouter", exact: true }).click();
  await dialog.getByRole("button", { name: "À moi d’essayer" }).click();
  const wrong = qs[0].hands.choices.find((c) => c.value !== qs[0].hands.target);
  await dialog.getByRole("button", { name: wrong.label, exact: true }).click();
  await dialog
    .getByRole("button", { name: "Je regarde si cela correspond" })
    .click();
  await expect(dialog.getByRole("status")).toContainText("essayer encore");
  await dialog
    .getByRole("button", { name: qs[0].hands.target, exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Je regarde si cela correspond" })
    .click();
  for (let i = 1; i < 6; i++) {
    await dialog.getByRole("button", { name: "Étape suivante" }).click();
    await answerFoundation(dialog, qs[i]);
  }
  await expect(
    dialog.getByRole("heading", { name: "Tu as terminé ce parcours !" }),
  ).toBeVisible();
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

test("math stories accept a numerical answer and let a child correct a mistake", async ({ page }) => {
  const plan = journeyThemePlan(createJourneyPlan(dayKey()), "compter");
  const q = dailyMission(plan).questions[0];
  await page.goto("/");
  await page.locator(".gentle-choice").first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "À moi d’essayer", exact: true }).click();
  const input = dialog.getByLabel("Ma réponse", { exact: true });
  await input.fill(String(Number(q.hands.target) + 1));
  await dialog.getByRole("button", { name: "Je regarde si cela correspond", exact: true }).click();
  await expect(dialog.getByRole("status")).toContainText("Reprends l’histoire");
  await expect(input).toBeEnabled();
  await input.fill(q.hands.target);
  await dialog.getByRole("button", { name: "Je regarde si cela correspond", exact: true }).click();
  await expect(dialog.getByRole("status")).toContainText("enregistré");
  await expect(dialog).toContainText(`${q.hands.initial} + ${q.hands.change} = ${q.hands.target}`);
});
