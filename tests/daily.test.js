import { test } from "node:test";
import assert from "node:assert/strict";
import { questionBank, questionById } from "../src/questionBank.js";
import {
  createDailyPlan,
  DAILY_ID,
  dailyMission,
  dayKey,
  dailyHistory,
  levelFor,
  skillSummary,
} from "../src/daily.js";
import {
  emptyProgress,
  validateProgress,
  scoreAttempt,
  starsFor,
  totalStars,
  completedCount,
  getBadges,
} from "../src/progress.js";
import { needsResponse, answerForResponse } from "../src/responses.js";
const responseFor = (q, wrong = false) =>
  q.mode === "creative"
    ? "Le renard découvre une étoile."
    : wrong
      ? q.inputKind === "number"
        ? String(Number(q.options[q.answer]) + 1)
        : "essai incorrect"
      : q.options[q.answer];
const makeAttempt = (plan, wrong = -1) => ({
  id: crypto.randomUUID(),
  missionId: DAILY_ID,
  date: `${plan.day}T12:00:00Z`,
  day: plan.day,
  round: plan.round,
  questionIds: plan.questionIds,
  responses: dailyMission(plan).questions.map((q, i) =>
    needsResponse(q) ? responseFor(q, i === wrong) : null,
  ),
  answers: dailyMission(plan).questions.map((q, i) =>
    needsResponse(q)
      ? answerForResponse(q, responseFor(q, i === wrong))
      : i === wrong
        ? (q.answer + 1) % 3
        : q.answer,
  ),
});
test("question bank has stable unique IDs, valid answers, visuals and all five subjects", () => {
  assert.ok(questionBank.length >= 800);
  assert.equal(questionById.size, questionBank.length);
  for (const q of questionBank) {
    assert.equal(q.options.length, 3);
    assert.equal(new Set(q.options).size, 3);
    assert.ok(q.answer >= 0 && q.answer < 3);
    assert.ok(q.art);
    assert.ok(q.explanation);
    assert.ok(q.level >= 1 && q.level <= 3);
    if (q.id.startsWith("add-v1-")) {
      const [, , a, b] = q.id.split("-");
      assert.equal(Number(q.options[q.answer]), Number(a) + Number(b));
    }
  }
  assert.deepEqual([...new Set(questionBank.map((q) => q.subject))].sort(), [
    "anglais",
    "arts",
    "francais",
    "maths",
    "monde",
  ]);
});
test("a daily plan has 8 different questions balanced across core subjects", () => {
  const p = createDailyPlan(emptyProgress(), "2026-10-27");
  const qs = dailyMission(p).questions;
  assert.equal(qs.length, 8);
  assert.equal(new Set(p.questionIds).size, 8);
  assert.equal(qs.filter((q) => q.subject === "francais").length, 3);
  assert.equal(qs.filter((q) => q.subject === "maths").length, 3);
  assert.equal(qs.filter((q) => q.subject === "monde").length, 1);
  assert.deepEqual(createDailyPlan(emptyProgress(), "2026-10-27"), p);
});
test("next day brings different questions and yesterday’s errors are reviewed", () => {
  const first = createDailyPlan(emptyProgress(), "2026-10-27");
  const wrong = first.questionIds.findIndex(
    (id) => questionById.get(id).skill === "problemes",
  );
  const a = makeAttempt(first, wrong);
  const next = createDailyPlan(
    { ...emptyProgress(), attempts: [a] },
    "2026-10-28",
  );
  assert.ok(next.questionIds.includes(first.questionIds[wrong]));
  assert.ok(
    next.questionIds.filter((id) => !first.questionIds.includes(id)).length >=
      6,
  );
  const saved = { ...emptyProgress(), attempts: [a], dailyPlans: [first] };
  assert.deepEqual(createDailyPlan(saved, first.day), first);
});
test("difficulty rises after repeated success and lowers after errors", () => {
  assert.equal(levelFor({ seen: 0, ratio: 0 }), 1);
  assert.equal(levelFor({ seen: 3, ratio: 1 }), 2);
  assert.equal(levelFor({ seen: 6, ratio: 1 }), 3);
  assert.equal(levelFor({ seen: 12, ratio: 0.4 }), 1);
});
test("daily sessions round trip with legacy progress; scores and rewards do not double on replay", () => {
  const plan = createDailyPlan(emptyProgress(), "2026-10-27");
  const attempt = makeAttempt(plan);
  const data = { ...emptyProgress(), attempts: [attempt], dailyPlans: [plan] };
  assert.deepEqual(validateProgress(JSON.parse(JSON.stringify(data))), data);
  assert.equal(
    scoreAttempt(attempt),
    dailyMission(plan).questions.filter((q) => q.mode !== "creative").length,
  );
  assert.equal(starsFor(attempt), 3);
  assert.equal(totalStars([attempt, { ...attempt, id: "replay" }]), 3);
  assert.equal(completedCount([attempt]), 0);
  assert.ok(getBadges([attempt])[0].unlocked);
  assert.ok(skillSummary([attempt]).some((s) => s.seen > 0));
  assert.equal(validateProgress(emptyProgress()).dailyPlans, undefined);
});
test("unknown questions, duplicate IDs, invalid days and malformed plans are rejected", () => {
  const plan = createDailyPlan(emptyProgress(), "2026-10-27");
  const a = makeAttempt(plan);
  for (const patch of [
    { questionIds: ["missing", ...a.questionIds.slice(1)] },
    { day: "2026-02-31" },
    { round: 10 },
    { date: 1234 },
    { questionIds: Array(8).fill(a.questionIds[0]) },
    { answers: [0] },
  ])
    assert.throws(() =>
      validateProgress({ ...emptyProgress(), attempts: [{ ...a, ...patch }] }),
    );
  assert.throws(() =>
    validateProgress({ ...emptyProgress(), dailyPlans: [plan, plan] }),
  );
  assert.throws(() => createDailyPlan(emptyProgress(), "not-a-date"));
});
test("France calendar handles midnight and summer-time changes", () => {
  assert.equal(dayKey(new Date("2026-10-27T23:30:00Z")), "2026-10-28");
  assert.equal(dayKey(new Date("2026-07-10T22:30:00Z")), "2026-07-11");
  const p = createDailyPlan(emptyProgress(), "2026-10-27");
  const week = dailyHistory([makeAttempt(p)], "2026-10-27");
  assert.equal(week.length, 7);
  assert.equal(week.at(-1).done, true);
  assert.equal(week[0].day, "2026-10-21");
});
test("a month of plans continues working with growing persistent history", () => {
  const progress = emptyProgress();
  const seen = new Set();
  for (let i = 1; i <= 28; i++) {
    const day = `2026-11-${String(i).padStart(2, "0")}`;
    const plan = createDailyPlan(progress, day);
    progress.attempts.push(makeAttempt(plan));
    plan.questionIds.forEach((id) => seen.add(id));
  }
  assert.ok(
    seen.size > 100,
    `Only ${seen.size} distinct questions across a month`,
  );
  assert.equal(validateProgress(progress).attempts.length, 28);
});
