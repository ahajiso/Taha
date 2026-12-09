import { test } from "node:test";
import assert from "node:assert/strict";
import {
  foundationQuestions,
  createFoundationPlan,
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

test("CP journeys contain six distinct steps per theme with real word problems and learning content", async () => {
  const { createJourneyPlan, journeyThemePlan } = await import(
    "../src/foundations.js"
  );
  for (let level = 1; level <= 3; level++)
    for (let day = 1; day <= 28; day++) {
      const plan = createJourneyPlan(
        `2026-11-${String(day).padStart(2, "0")}`,
        level,
      );
      assert.equal(plan.questionIds.length, 18);
      assert.equal(new Set(plan.questionIds).size, 18);
      const maths = journeyThemePlan(plan, "compter").questionIds.map((id) =>
        foundationQuestions.find((q) => q.id === id),
      );
      assert.equal(maths.filter((q) => q.hands.operation === "plus").length, 1);
      assert.equal(
        maths.filter((q) => q.hands.operation === "moins").length,
        1,
      );
      // Objectifs CP (Lumni) : dizaines, comparer, suite des nombres, calcul mental.
      for (const part of ["-dizaines-", "-bataille-", "-train-"])
        assert.equal(maths.filter((q) => q.id.includes(part)).length, 1, part);
      assert.equal(maths.filter((q) => /-(double|complement)-/.test(q.id)).length, 1);
      assert.ok(maths.every((q) => q.hands.palier <= level));
      for (const q of maths.filter((q) => q.hands.kind === "story"))
        assert.equal(
          Number(q.hands.target),
          q.hands.initial +
            (q.hands.operation === "plus" ? q.hands.change : -q.hands.change),
        );
      const letters = journeyThemePlan(plan, "lettres").questionIds.map((id) =>
        foundationQuestions.find((q) => q.id === id),
      );
      assert.equal(letters.filter((q) => q.hands.kind === "trace").length, 1);
      const science = journeyThemePlan(plan, "observer").questionIds.map((id) =>
        foundationQuestions.find((q) => q.id === id),
      );
      assert.ok(
        science.every(
          (q) => q.skill === "sciences" && q.hands.demo && q.hands.offline,
        ),
      );
      for (const q of [...letters, ...science].filter(
        (q) => q.hands.kind === "match",
      ))
        assert.equal(
          q.hands.choices.filter((c) => c.value === q.hands.target).length,
          1,
        );
      assert.equal(maths.filter(q => q.hands.kind === "story").length, 2);
      assert.equal(letters.filter(q => q.id.includes("-son-")).length, 1);
      assert.equal(letters.filter(q => q.hands.kind === "clap").length, 1);
      assert.equal(new Set(science.filter(q => q.hands.category).map(q => q.hands.category)).size, 4);
      const q = maths[0];
      const a = {
        ...attempt(),
        id: `new-${day}`,
        round: plan.round,
        day: plan.day,
        questionIds: [q.id],
        responses: [
          JSON.stringify({ value: q.hands.target, tries: 0, helped: false }),
        ],
      };
      assert.equal(
        validateProgress({
          ...emptyProgress(),
          dailyPlans: [plan],
          attempts: [a],
        }).attempts.length,
        1,
      );
    }
  const today = createJourneyPlan("2026-11-08");
  assert.notDeepEqual(
    today.questionIds,
    createJourneyPlan("2026-11-09").questionIds,
  );
  assert.deepEqual(
    validateProgress({
      ...emptyProgress(),
      dailyPlans: [plan, today],
    }).dailyPlans.map((p) => p.round),
    [100, 200],
  );
});

test("a year of math journeys varies calculations rather than just story skins", async () => {
  const { createJourneyPlan, journeyThemePlan } = await import('../src/foundations.js');
  for (const level of [1, 2, 3]) {
    const seen = { plus: new Set(), moins: new Set() };
    for (let d = 0; d < 365; d++) {
      const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
      const qs = journeyThemePlan(createJourneyPlan(day, level), 'compter').questionIds
        .map(id => foundationQuestions.find(q => q.id === id));
      for (const operation of ['plus', 'moins']) {
        const [h] = qs.filter(q => q.hands.operation === operation).map(q => q.hands);
        seen[operation].add(`${h.initial},${h.change}`);
      }
      // Consecutive days do not repeat the same calculation.
      const next = new Date(Date.UTC(2026, 0, 2 + d)).toISOString().slice(0, 10);
      const story = (p) => p.questionIds.slice(0, 2).map(id => foundationQuestions.find(q => q.id === id).hands)
        .map(h => `${h.operation}${h.initial},${h.change}`).join();
      assert.notEqual(story(createJourneyPlan(day, level)), story(createJourneyPlan(next, level)), day);
    }
    for (const operation of ['plus', 'moins']) {
      const available = new Set(foundationQuestions
        .filter(q => q.id.startsWith('base-v5-') && q.hands.palier === level && q.hands.operation === operation)
        .map(q => `${q.hands.initial},${q.hands.change}`));
      assert.ok(seen[operation].size >= Math.min(8, available.size - 2), `level ${level} ${operation}`);
    }
  }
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

test("a journey saved before the Lumni update is replaced by today's new plan", async () => {
  const { createJourneyPlan, todayJourneyPlan, isCurrentJourneyPlan } = await import('../src/foundations.js');
  const fresh = createJourneyPlan('2026-12-09', 1);
  const old = { ...fresh, questionIds: fresh.questionIds.map((id, i) =>
    id.startsWith('base-v6-') ? foundationQuestions.filter(q => q.id.startsWith('base-v4-'))[i].id : id) };
  assert.equal(isCurrentJourneyPlan(old), false);
  assert.equal(todayJourneyPlan(old, fresh), fresh);
  assert.equal(todayJourneyPlan(fresh, createJourneyPlan('2026-12-10', 1)), fresh);
  assert.equal(todayJourneyPlan(undefined, fresh), fresh);
});
