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
