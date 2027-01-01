import { test } from "node:test";
import assert from "node:assert/strict";
import {
  foundationQuestions,
  createFoundationPlan,
  createJourneyPlan,
  plansWithStep,
} from "../src/foundations.js";
import {
  emptyProgress,
  validateProgress,
  starsFor,
  scoreAttempt,
} from "../src/progress.js";
import { dailyMission, skillSummary } from "../src/daily.js";
const plan = createFoundationPlan("2026-11-03");
function attempt(i = 0, tries = 0, helped = false) {
  const q = foundationQuestions.find((q) => q.id === plan.questionIds[i]);
  return {
    id: `base-${i}`,
    missionId: "daily-v1",
    date: "2026-11-03T12:00:00Z",
    day: plan.day,
    round: plan.round,
    questionIds: [q.id],
    answers: [0],
    responses: [JSON.stringify({ value: q.hands.target, tries, helped })],
  };
}
test("the starting point isolates quantities 1–3, one vowel and one color", () => {
  for (let d = 1; d <= 28; d++) {
    const p = createFoundationPlan(`2026-11-${String(d).padStart(2, "0")}`);
    const qs = p.questionIds.map((id) =>
      foundationQuestions.find((q) => q.id === id),
    );
    assert.equal(qs.length, 3);
    assert.ok(qs[0].hands.quantity <= 3);
    assert.ok(["a", "i", "o"].includes(qs[1].hands.target));
    assert.equal(qs[2].hands.kind, "color");
    assert.ok(qs.every((q) => q.prompt.length < 55 && !q.lesson));
  }
});
test("paliers are explicitly selected, never inferred from scores", () => {
  const p2 = createFoundationPlan("2026-11-03", 2),
    p3 = createFoundationPlan("2026-11-03", 3);
  assert.equal(p2.round, 101);
  assert.equal(p3.round, 102);
  assert.equal(
    foundationQuestions.find((q) => q.id === p2.questionIds[2]).hands.kind,
    "shape",
  );
  assert.equal(
    foundationQuestions.find((q) => q.id === p3.questionIds[1]).hands.kind,
    "word",
  );
  assert.throws(() => createFoundationPlan("2026-11-03", 4));
});
test("single workshops and three-item plans round-trip beside legacy eight-item plans", () => {
  const data = {
    ...emptyProgress(),
    foundationLevel: 1,
    dailyPlans: [plan],
    attempts: [attempt()],
  };
  assert.deepEqual(validateProgress(JSON.parse(JSON.stringify(data))), data);
  assert.equal(dailyMission(attempt()).questions.length, 1);
  assert.equal(starsFor(attempt()), 0);
  assert.equal(scoreAttempt(attempt()), 0);
  assert.throws(() => validateProgress({ ...data, foundationLevel: 4 }));
});
test("completed manipulations retain assistance without becoming correctness grades", () => {
  const a = attempt(0, 2, true);
  const stats = skillSummary([a]).find((s) => s.id === "nombres");
  assert.equal(stats.practiceCount, 1);
  assert.equal(stats.independentCount, 0);
  assert.equal(stats.seen, 0);
  assert.equal(
    skillSummary([attempt()]).find((s) => s.id === "nombres").independentCount,
    1,
  );
});
test("fabricated finished values and invalid response metadata are rejected", () => {
  for (const r of [
    { value: "999", tries: 0, helped: false },
    { value: "1", tries: -1, helped: false },
    { value: "1", tries: 0, helped: "no" },
    {},
  ])
    assert.throws(() =>
      validateProgress({
        ...emptyProgress(),
        attempts: [{ ...attempt(), responses: [JSON.stringify(r)] }],
      }),
    );
});

const days = (count) =>
  Array.from({ length: count }, (_, d) => new Date(Date.UTC(2026, 11, 27 + d)).toISOString().slice(0, 10));
const done = (plan, id, tries = 0) => ({
  ...attempt(), id: `${plan.day}-${id}`, day: plan.day, round: plan.round, questionIds: [id],
  responses: [JSON.stringify({ value: byId(id).hands.target, tries, helped: false })],
});
const byId = (id) => foundationQuestions.find((q) => q.id === id);

test("journeys have four islands of six different steps, valid and storable", async () => {
  const { createJourneyPlan, journeyThemePlan } = await import("../src/foundations.js");
  for (const level of [1, 2, 3])
    for (const day of days(30)) {
      const plan = createJourneyPlan(day, level);
      assert.equal(new Set(plan.questionIds).size, 24);
      for (const theme of ["compter", "lettres", "observer", "couleurs"])
        assert.equal(journeyThemePlan(plan, theme).questionIds.length, 6, theme);
      assert.ok(plan.questionIds.every((id) => byId(id).hands.palier <= level));
      const stored = { ...emptyProgress(), dailyPlans: [plan], attempts: [done(plan, plan.questionIds[0])] };
      assert.deepEqual(validateProgress(stored).dailyPlans, [plan]);
    }
  assert.throws(() => createJourneyPlan("2026-12-27", 4));
});

test("a month of play does not repeat yesterday, and reading covers many words and formats", async () => {
  const { createJourneyPlan, journeyThemePlan } = await import("../src/foundations.js");
  for (const level of [1, 2, 3]) {
    const attempts = [], words = new Set(), formats = new Set();
    let yesterday = [];
    for (const day of days(30)) {
      const plan = createJourneyPlan(day, level, attempts);
      const repeated = plan.questionIds.filter((id) => yesterday.includes(id));
      assert.deepEqual(repeated, [], `${day} palier ${level}`);
      yesterday = plan.questionIds;
      attempts.push(...plan.questionIds.map((id) => done(plan, id)));
      for (const id of journeyThemePlan(plan, "lettres").questionIds) {
        words.add(byId(id).hands.say || byId(id).hands.target);
        formats.add(byId(id).hands.format);
      }
    }
    assert.ok(words.size >= 50, `palier ${level} : ${words.size} mots ou syllabes`);
    assert.ok(formats.size >= 9, `palier ${level} : ${formats.size} formats`);
  }
});

test("a difficult activity comes back two days later", async () => {
  const { createJourneyPlan } = await import("../src/foundations.js");
  const plan = createJourneyPlan("2026-12-27", 1);
  const id = plan.questionIds.find((q) => q.includes("-lire-"));
  const attempts = plan.questionIds.map((q) => done(plan, q, q === id ? 3 : 0));
  assert.ok(!createJourneyPlan("2026-12-28", 1, attempts).questionIds.includes(id));
  assert.ok(["2026-12-29", "2026-12-30", "2026-12-31"].some((d) => createJourneyPlan(d, 1, attempts).questionIds.includes(id)));
});

test("adventure questions have one right answer and never show it in the question", async () => {
  const { adventureQuestions, mixOf, WORDS } = await import("../src/aventures.js");
  assert.equal(new Set(adventureQuestions.map((q) => q.id)).size, adventureQuestions.length);
  for (const w of WORDS) assert.equal(w.parts.join(""), w.word);
  for (const q of adventureQuestions) {
    const h = q.hands;
    assert.match(q.id, /^base-v7-[a-z0-9-]+$/);
    assert.ok(["Taha", "Enzo", "Idriss"].includes(h.ami) && h.demo && h.feedback && h.offline && h.objectif, q.id);
    if (h.choices) {
      assert.equal(h.choices.length, 3, q.id);
      assert.equal(new Set(h.choices.map((c) => c.value)).size, 3, q.id);
      assert.equal(h.choices.filter((c) => c.value === h.target).length, 1, q.id);
    }
    if (h.kind === "bricks") {
      const box = [...h.bricks];
      for (const part of h.target.split("-")) assert.ok(box.splice(box.indexOf(part), 1)[0] === part, q.id);
    }
    if (h.kind === "paint") {
      const good = h.paints.flatMap((a, i) => h.paints.slice(i + 1).filter((b) => mixOf(a, b) === h.result).map((b) => [a, b].sort().join("+")));
      assert.deepEqual(good, [h.target], q.id);
    }
    // Dans les exercices d'écoute, le mot n'est écrit ni dans la question ni dans l'indice.
    if (["briques", "manque", "oreille", "tambour", "jumeaux"].includes(h.format))
      assert.ok(!`${q.prompt} ${h.demo}`.includes(h.say), q.id);
    if (h.format === "ecoute") assert.ok(!h.sayMore.includes("undefined"), q.id);
    if (h.format === "monde") assert.ok(!h.demo.toLowerCase().includes(h.target.toLowerCase()), q.id);
  }
});

test("colours start from the base paints, then the secondary ones, then white and black", async () => {
  const { adventureQuestions, BASE, SECONDARY, LAB_STEPS, labStep, labHint, mixOf } = await import("../src/aventures.js");
  const { createJourneyPlan } = await import("../src/foundations.js");
  const byId = new Map(adventureQuestions.map((q) => [q.id, q]));
  const colors = (plan) => plan.questionIds.map((id) => byId.get(id)?.hands).filter((h) => h?.theme === "couleurs").map((h) => h.result || h.target);
  for (const level of [1, 2, 3]) {
    const first = createJourneyPlan("2026-12-27", level);
    // « recherche » a pour réponse un objet, mais garde sa couleur dans « result ».
    assert.deepEqual([...new Set(colors(first))].sort(), [...SECONDARY].sort());
    const attempts = first.questionIds.map((q) => done(first, q));
    assert.ok(colors(createJourneyPlan("2026-12-28", level, attempts)).some((c) => !SECONDARY.includes(c)));
  }
  for (const q of adventureQuestions.filter((x) => x.hands.kind === "paint"))
    assert.deepEqual(q.hands.paints.slice(0, 3), BASE.slice(0, 3), q.id);
  // En suivant les indices, chaque étape du labo se termine, dans l'ordre.
  const found = [], steps = [];
  while (labStep(found)) {
    const step = LAB_STEPS.indexOf(labStep(found));
    const [a, b, result] = labHint(found);
    assert.ok([a, b].every((c) => BASE.includes(c) || found.includes(c)) && mixOf(a, b) === result);
    found.push(result);
    steps.push(step);
  }
  assert.deepEqual([...new Set(steps)], [0, 1, 2, 3]);
  assert.deepEqual(found.slice(0, 3).sort(), [...SECONDARY].sort());
});

test("every sentence of the current journeys has its recording", async () => {
  const { existsSync, statSync } = await import("node:fs");
  const { journeyBank } = await import("../src/foundations.js");
  const { labTexts } = await import("../src/aventures.js");
  const { buildTexts } = await import("../src/constructions.js");
  const { groupTexts } = await import("../src/groupe.js");
  const { voiceFile, voiceTexts, CHEERS, RETRY, ISLAND_DONE } = await import("../src/voix.js");
  const texts = [...new Set([...CHEERS, ...RETRY, ISLAND_DONE, ...labTexts, ...buildTexts, ...groupTexts, ...journeyBank.flatMap(voiceTexts)])];
  assert.equal(new Set(texts.map(voiceFile)).size, texts.length, "collision de noms de fichiers");
  const missing = texts.filter((t) => {
    const file = new URL(`../public/voix/${voiceFile(t)}.mp3`, import.meta.url);
    return !existsSync(file) || statSync(file).size < 500;
  });
  assert.deepEqual(missing, []);
});

test("Lumni-aligned activities are valid, unique and pronounceable", async () => {
  const { lumniQuestions, SOUNDS } = await import('../src/lumni.js');
  assert.equal(new Set(lumniQuestions.map(q => q.id)).size, lumniQuestions.length);
  for (const q of lumniQuestions) {
    assert.match(q.id, /^base-v6-[a-z0-9-]+$/);
    assert.ok(q.hands.demo && q.hands.offline && q.hands.objectif, q.id);
    if (q.hands.choices) {
      assert.equal(q.hands.choices.filter(c => c.value === q.hands.target).length, 1, q.id);
      assert.equal(new Set(q.hands.choices.map(c => c.value)).size, q.hands.choices.length, q.id);
    }
    if (q.hands.kind === "tens") assert.equal(String(q.hands.quantity), q.hands.target);
    if (q.id.includes("-son-")) {
      const word = q.hands.say;
      assert.ok(word.includes(q.hands.target), q.id);
      for (const c of q.hands.choices.filter(c => c.value !== q.hands.target))
        assert.ok(!word.includes(c.value) && SOUNDS[c.value], `${q.id} ${c.value}`);
    }
    if (q.id.includes("-bataille-")) assert.equal(q.hands.target, String(Math.max(...q.hands.choices.map(c => Number(c.value)))));
  }
});

test("saved repeated 18+1 stories are repaired while completed answers stay valid", async () => {
  const { createJourneyPlan, diversifyJourneyPlan } = await import('../src/foundations.js');
  const plan = createJourneyPlan('2026-12-09', 3);
  const repeated = ['bus', 'jardin', 'billes'].map(c => `base-v5-histoire-3-plus-18-1-${c}`);
  plan.questionIds.splice(0, 3, ...repeated);
  const completed = { ...attempt(), id: 'completed-story', day: plan.day, round: plan.round,
    questionIds: [repeated[0]], responses: [JSON.stringify({value:'19', tries:0, helped:false})] };
  const repaired = diversifyJourneyPlan(plan, [completed]);
  assert.equal(repaired.questionIds[0], repeated[0]);
  assert.deepEqual(repaired.questionIds.slice(6), plan.questionIds.slice(6));
  const hs = repaired.questionIds.slice(0, 3).map(id => foundationQuestions.find(q => q.id === id).hands);
  assert.equal(new Set(hs.map(h => `${h.initial},${h.change}`)).size, 3);
  assert.deepEqual(diversifyJourneyPlan(repaired, [completed]), repaired);
  assert.equal(validateProgress({...emptyProgress(), dailyPlans:[repaired], attempts:[completed]}).attempts.length, 1);
});

test("a journey saved before this update is replaced by today's new plan", async () => {
  const { createJourneyPlan, todayJourneyPlan, isCurrentJourneyPlan } = await import('../src/foundations.js');
  const fresh = createJourneyPlan('2026-12-09', 1);
  const old = { ...fresh, questionIds: fresh.questionIds.map((id, i) =>
    id.startsWith('base-v7-') ? foundationQuestions.filter(q => q.id.startsWith('base-v4-'))[i].id : id) };
  assert.equal(isCurrentJourneyPlan(old), false);
  assert.equal(todayJourneyPlan(old, fresh), fresh);
  assert.equal(todayJourneyPlan(fresh, createJourneyPlan('2026-12-10', 1)), fresh);
  assert.equal(todayJourneyPlan(undefined, fresh), fresh);
});

test("math stays at CP level, and retired questions leave today's plan but not the carnet", async () => {
  const { journeyBank, createJourneyPlan, diversifyJourneyPlan } = await import("../src/foundations.js");
  const { RETIRED } = await import("../src/aventures.js");
  const maths = journeyBank.filter((q) => q.hands.theme === "compter");
  for (const q of maths) {
    const h = q.hands;
    if (["combien", "poser", "ranger", "suite", "calcul", "monnaie"].includes(h.format))
      for (const n of `${h.target} ${(h.train || []).join(" ")}`.match(/\d+/g)) assert.ok(Number(n) < 70, q.id);
    if (["histoire", "partage"].includes(h.format)) assert.ok(h.counters && h.counters.a <= 20 && Number(h.target) <= 20, q.id);
  }
  const plan = createJourneyPlan("2026-12-26", 3);
  const [first, second] = RETIRED;
  plan.questionIds.splice(0, 2, first, second);
  const kept = { ...attempt(), id: "kept", day: plan.day, round: plan.round, questionIds: [first],
    responses: [JSON.stringify({ value: byId(first).hands.target, tries: 0, helped: false })] };
  const repaired = diversifyJourneyPlan(plan, [kept]);
  assert.equal(repaired.questionIds[0], first);
  assert.ok(!repaired.questionIds.slice(1).some((id) => RETIRED.has(id)));
  assert.equal(new Set(repaired.questionIds).size, 24);
  assert.equal(validateProgress({ ...emptyProgress(), dailyPlans: [repaired], attempts: [kept] }).attempts.length, 1);
});

test("steps played without the server are always accepted by the carnet", () => {
  const day = "2026-12-29";
  const step = (id, round = 200) => ({ day, round, questionIds: [id] });
  const local = createJourneyPlan(day, 1, []);
  // Le serveur n'avait encore rien préparé : il retrouve le même parcours.
  const created = plansWithStep(undefined, step(local.questionIds[5]), []);
  assert.deepEqual(created, [local]);
  assert.equal(plansWithStep(created, step(local.questionIds[6]), []), created);
  // Un autre appareil avait un parcours différent : l'étape y prend une place, sans toucher aux étapes faites.
  const theme = (id) => foundationQuestions.find((q) => q.id === id).hands.theme;
  const other = createJourneyPlan("2026-12-20", 1, []).questionIds.find((id) => !local.questionIds.includes(id));
  const first = local.questionIds.find((id) => theme(id) === theme(other));
  const [merged] = plansWithStep([local], step(other), [step(first)]);
  assert.equal(merged.questionIds.length, 24);
  assert.ok(merged.questionIds.includes(other) && merged.questionIds.includes(first));
  // Les très anciens parcours restent refusés.
  assert.equal(plansWithStep([], step(plan.questionIds[0], 100), []), null);
});
