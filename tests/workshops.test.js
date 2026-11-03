import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { questionBank } from "../src/questionBank.js";
import { workshopQuestions } from "../src/workshops.js";
import {
  needsResponse,
  answerForResponse,
  assessedQuestions,
} from "../src/responses.js";
import {
  emptyProgress,
  validateProgress,
  scoreAttempt,
  starsFor,
} from "../src/progress.js";
import { createDailyPlan, dailyMission, skillSummary } from "../src/daily.js";
test("historical v1 questions and answer order remain unchanged", () => {
  const old = questionBank.filter((q) => !q.id.endsWith("-v2"));
  assert.equal(old.length, 891);
  assert.equal(
    createHash("sha256").update(JSON.stringify(old)).digest("hex"),
    "3133c15bf1a86bc6b8ec88dd390273bf6433880fd0198413f08ccecfa7def2c2",
  );
});
test("word problems and sharing have mathematically correct answers", () => {
  for (const q of workshopQuestions.filter((q) => q.skill === "problemes")) {
    const value = Number(q.options[q.answer]);
    const art = q.art;
    if (art.type === "addition") assert.equal(value, art.a + art.b);
    if (art.type === "subtraction") assert.equal(value, art.a - art.b);
    if (art.type === "sharing") assert.equal(value, art.count / art.baskets);
    assert.ok(q.hint);
    assert.equal(q.mode, "input");
  }
});
test("sentence builders provide exactly the words of a valid target sentence", () => {
  for (const q of workshopQuestions.filter((q) => q.mode === "order"))
    assert.deepEqual(
      [...q.words].sort(),
      q.options[q.answer].split(" ").sort(),
    );
});
test("six scientific lessons each include an interactive model, an explanation and two questions", () => {
  const science = workshopQuestions.filter((q) => q.mode === "science");
  assert.equal(new Set(science.map((q) => q.lesson.lab)).size, 6);
  assert.equal(science.length, 12);
  for (const q of science) {
    assert.ok(q.lesson.text.length > 80);
    assert.ok(q.explanation.length > 30);
    assert.equal(new Set(q.options).size, 3);
  }
});
test("written correction accepts case and spaces but teaches accents; numeric text is checked", () => {
  const word = workshopQuestions.find((q) => q.model === "vélo");
  assert.equal(answerForResponse(word, " VÉLO "), word.answer);
  assert.notEqual(answerForResponse(word, "velo"), word.answer);
  const number = workshopQuestions.find((q) => q.inputKind === "number");
  assert.equal(
    answerForResponse(number, `0${number.options[number.answer]}`),
    number.answer,
  );
  assert.notEqual(answerForResponse(number, "abc"), number.answer);
});
test("a month includes writing, sentence construction, word problems and science lessons", () => {
  const modes = new Set();
  let free = 0;
  for (let day = 1; day <= 28; day++) {
    const plan = createDailyPlan(
      emptyProgress(),
      `2026-11-${String(day).padStart(2, "0")}`,
    );
    const qs = dailyMission(plan).questions;
    assert.ok(qs.some((q) => q.skill === "problemes"));
    assert.ok(qs.some((q) => q.skill === "ecriture"));
    assert.ok(qs.some((q) => q.mode === "science"));
    qs.forEach((q) => modes.add(q.mode));
    if (qs.some((q) => q.mode === "creative")) free++;
  }
  assert.ok(modes.has("order"));
  assert.ok(modes.has("input"));
  assert.ok(free >= 8 && free <= 10);
});
test("written work survives backups; forged correction indices and absent text are rejected", () => {
  const plan = createDailyPlan(emptyProgress(), "2026-11-03");
  const qs = dailyMission(plan).questions;
  const responses = qs.map((q) =>
    needsResponse(q)
      ? q.mode === "creative"
        ? "Mon robot dessine la lune."
        : q.options[q.answer]
      : null,
  );
  const attempt = {
    id: "written-session",
    missionId: "daily-v1",
    date: "2026-11-03T12:00:00Z",
    day: plan.day,
    round: 0,
    questionIds: plan.questionIds,
    answers: qs.map((q) => q.answer),
    responses,
  };
  const data = { ...emptyProgress(), attempts: [attempt], dailyPlans: [plan] };
  assert.deepEqual(validateProgress(JSON.parse(JSON.stringify(data))), data);
  assert.equal(scoreAttempt(attempt), assessedQuestions(qs));
  assert.equal(starsFor(attempt), 3);
  const typed = qs.findIndex((q) => q.mode === "input");
  assert.ok(typed >= 0);
  const forged = {
    ...attempt,
    responses: responses.map((r, i) => (i === typed ? "999" : r)),
  };
  assert.throws(() => validateProgress({ ...data, attempts: [forged] }));
  assert.throws(() =>
    validateProgress({
      ...data,
      attempts: [{ ...attempt, responses: undefined }],
    }),
  );
});
test("invented phrases are saved for parent review and excluded from automatic correctness", () => {
  let plan;
  for (let d = 1; d <= 7; d++) {
    const p = createDailyPlan(emptyProgress(), `2026-11-0${d}`);
    if (dailyMission(p).questions.some((q) => q.mode === "creative")) {
      plan = p;
      break;
    }
  }
  const qs = dailyMission(plan).questions;
  const a = {
    id: "free-writing",
    missionId: "daily-v1",
    date: `${plan.day}T12:00:00Z`,
    day: plan.day,
    round: 0,
    questionIds: plan.questionIds,
    answers: qs.map((q) => q.answer),
    responses: qs.map((q) =>
      needsResponse(q)
        ? q.mode === "creative"
          ? "Une lune en chocolat !"
          : q.options[q.answer]
        : null,
    ),
  };
  assert.equal(scoreAttempt(a), 7);
  const stat = skillSummary([a]).find((s) => s.id === "ecriture");
  assert.equal(stat.seen, 0);
  assert.equal(stat.productionCount, 1);
  assert.equal(
    validateProgress({
      ...emptyProgress(),
      attempts: [a],
    }).attempts[0].responses.find((r) => r === "Une lune en chocolat !"),
    "Une lune en chocolat !",
  );
});
