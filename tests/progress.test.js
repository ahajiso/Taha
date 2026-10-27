import { test } from "node:test";
import assert from "node:assert/strict";
import { missions, subjects } from "../src/data.js";
import {
  emptyProgress,
  validateProgress,
  scoreAttempt,
  starsFor,
  missionStats,
  totalStars,
  completedCount,
  getBadges,
} from "../src/progress.js";
const attempt = (mission = missions[0], overrides = {}) => ({
  id: crypto.randomUUID(),
  missionId: mission.id,
  date: new Date().toISOString(),
  answers: mission.questions.map((q) => q.answer),
  ...overrides,
});
test("all missions have valid, unambiguous answer indices and belong to a subject", () => {
  assert.equal(new Set(missions.map((m) => m.id)).size, missions.length);
  for (const m of missions) {
    assert.ok(subjects.some((s) => s.id === m.subject));
    assert.equal(m.questions.length, 4);
    for (const q of m.questions) {
      assert.ok(q.answer >= 0 && q.answer < q.options.length);
      assert.equal(new Set(q.options).size, q.options.length);
      assert.ok(q.explanation);
    }
  }
});
test("scores first submitted answers and awards 1, 2 or 3 stars", () => {
  const perfect = attempt();
  assert.equal(scoreAttempt(perfect), 4);
  assert.equal(starsFor(perfect), 3);
  const none = attempt(missions[0], {
    answers: missions[0].questions.map(
      (q) => (q.answer + 1) % q.options.length,
    ),
  });
  assert.equal(scoreAttempt(none), 0);
  assert.equal(starsFor(none), 1);
  const half = {
    ...none,
    answers: [...perfect.answers.slice(0, 2), ...none.answers.slice(2)],
  };
  assert.equal(scoreAttempt(half), 2);
  assert.equal(starsFor(half), 2);
});
test("replaying does not inflate stars or completed missions and preserves the best attempt", () => {
  const perfect = attempt();
  const poor = attempt(missions[0], { answers: [2, 2, 0, 0] });
  assert.equal(totalStars([perfect, poor]), 3);
  assert.equal(completedCount([perfect, poor]), 1);
  assert.deepEqual(missionStats([perfect, poor], missions[0].id), {
    count: 2,
    stars: 3,
    best: 4,
  });
});
test("badges unlock from completed activity and subject diversity", () => {
  assert.equal(getBadges([]).filter((b) => b.unlocked).length, 0);
  const all = missions.map((m) => attempt(m));
  assert.equal(getBadges(all).filter((b) => b.unlocked).length, 4);
  assert.equal(totalStars(all), 30);
});
test("backup validation accepts a round trip and strips unexpected fields", () => {
  const data = { ...emptyProgress(), attempts: [attempt()], extra: "ignored" };
  assert.deepEqual(validateProgress(JSON.parse(JSON.stringify(data))), {
    version: 1,
    name: "Taha",
    attempts: data.attempts,
  });
});
test("backup validation rejects malformed or unknown sessions", () => {
  for (const value of [
    null,
    {},
    { ...emptyProgress(), name: "" },
    {
      ...emptyProgress(),
      attempts: [attempt(missions[0], { missionId: "missing" })],
    },
    {
      ...emptyProgress(),
      attempts: [attempt(missions[0], { answers: [99, 1, 1, 1] })],
    },
    { ...emptyProgress(), attempts: [attempt(missions[0], { date: "bad" })] },
    { ...emptyProgress(), attempts: [attempt(missions[0], { answers: [] })] },
  ])
    assert.throws(() => validateProgress(value));
});
