import { parseHandsResponse } from "./responses.js";
import { missions } from "./data.js";
import { questionBank, questionById, skills } from "./questionBank.js";
export const DAILY_ID = "daily-v1";
export const DAILY_SIZE = 8;
export const dayKey = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
};
export const validDay = (day) =>
  typeof day === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) &&
  new Date(day).toISOString().slice(0, 10) === day;
const oldSkills = {
  sons: "sons",
  mots: "lecture",
  nombres: "nombres",
  calculs: "calcul",
  vivant: "vivant",
  temps: "temps",
  hello: "anglais",
  colors: "anglais",
  couleurs: "arts",
  formes: "arts",
};
export function attemptQuestions(a) {
  return a.missionId === DAILY_ID
    ? a.questionIds.map((id) => questionById.get(id))
    : missions
        .find((m) => m.id === a.missionId)
        ?.questions.map((q) => ({
          ...q,
          skill: oldSkills[a.missionId],
          subject: missions.find((m) => m.id === a.missionId).subject,
          level: 1,
        })) || [];
}
export function dailyMission(plan) {
  return {
    id: DAILY_ID,
    title:
      plan.questionIds.length === 1 &&
      questionById.get(plan.questionIds[0])?.mode === "hands"
        ? questionById.get(plan.questionIds[0]).hands.title
        : plan.round
          ? "Une aventure bonus"
          : "Mon aventure du jour",
    skill: "Ma séance de CP",
    subject: "daily",
    duration: 10,
    day: plan.day,
    round: plan.round,
    questionIds: plan.questionIds,
    questions: plan.questionIds.map((id) => questionById.get(id)),
  };
}
export function skillSummary(attempts) {
  const result = {};
  for (const a of [...attempts].sort((a, b) => a.date.localeCompare(b.date)))
    attemptQuestions(a).forEach((q, i) => {
      if (!q) return;
      const list = result[q.skill] || (result[q.skill] = []);
      list.push({
        correct: ["creative", "hands"].includes(q.mode)
          ? null
          : a.answers[i] === q.answer,
        practice:
          q.mode === "hands" ? parseHandsResponse(q, a.responses?.[i]) : null,
        date: a.date,
        questionId: q.id,
      });
    });
  return Object.entries(skills).map(([id, label]) => {
    const records = (result[id] || []).slice(-12);
    const assessed = records.filter((r) => r.correct !== null);
    const practices = records.filter((r) => r.practice);
    const practiceCount = practices.length;
    const independentCount = practices.filter(
      (r) => r.practice.tries === 0 && !r.practice.helped,
    ).length;
    const productionCount = records.filter(
      (r) => r.correct === null && !r.practice,
    ).length;
    const correct = assessed.filter((r) => r.correct).length;
    return {
      id,
      label,
      productionCount,
      practiceCount,
      independentCount,
      seen: assessed.length,
      correct,
      ratio: assessed.length ? correct / assessed.length : 0,
      records,
    };
  });
}
export function levelFor(stat) {
  return stat?.seen >= 6 && stat.ratio >= 0.85
    ? 3
    : stat?.seen >= 3 && stat.ratio >= 0.65
      ? 2
      : 1;
}
function random(seed) {
  let state = [...seed].reduce(
    (s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
export function createDailyPlan(progress, day, round = 0) {
  if (!validDay(day) || !Number.isInteger(round) || round < 0 || round > 9)
    throw new Error("Séance quotidienne invalide.");
  const saved =
    progress.dailyPlans?.find((p) => p.day === day && p.round === round) ||
    progress.attempts.find(
      (a) => a.missionId === DAILY_ID && a.day === day && a.round === round,
    );
  if (saved) return { day, round, questionIds: [...saved.questionIds] };
  const rng = random(`${day}:${round}:daily-v1`);
  const stats = Object.fromEntries(
    skillSummary(progress.attempts).map((s) => [s.id, s]),
  );
  const weak = (a, b) =>
    stats[a].seen === 0 && stats[b].seen === 0
      ? rng() < 0.5
        ? a
        : b
      : stats[a].ratio <= stats[b].ratio
        ? a
        : b;
  const slots = [
    "lecture-jeu",
    weak("sons", "lecture"),
    "ecriture",
    "nombres",
    "problemes",
    weak("calcul", "problemes"),
    "sciences",
    Number(day.replaceAll("-", "")) % 2 ? "anglais" : "arts",
  ];
  const latest = new Map();
  for (const a of [...progress.attempts].sort((a, b) =>
    a.date.localeCompare(b.date),
  ))
    attemptQuestions(a).forEach((q, i) => {
      if (q?.id)
        latest.set(q.id, {
          day: a.day || dayKey(new Date(a.date)),
          correct: ["creative", "hands"].includes(q.mode)
            ? null
            : a.answers[i] === q.answer,
          practice:
            q.mode === "hands" ? parseHandsResponse(q, a.responses?.[i]) : null,
        });
    });
  const selected = [];
  let reviews = 0;
  for (const skill of slots) {
    const level = levelFor(stats[skill]);
    const choices = questionBank
      .filter((q) => {
        const cycle = Math.floor(Date.parse(day) / 86400000) + round;
        const formatAllowed =
          skill === "ecriture"
            ? (cycle % 3 === 0) === (q.mode === "creative")
            : skill === "lecture-jeu"
              ? (cycle % 2 === 0) === (q.mode === "order")
              : true;
        return (
          q.mode !== "hands" &&
          q.skill === skill &&
          !selected.includes(q.id) &&
          formatAllowed
        );
      })
      .map((q) => {
        const last = latest.get(q.id);
        const age = last
          ? (Date.parse(day) - Date.parse(last.day)) / 86400000
          : Infinity;
        let priority = last
          ? !last.correct && age >= 1
            ? 95
            : last.correct && age >= 3
              ? 75
              : -100
          : 60;
        if (round && last && last.day === day && !last.correct) priority = 85;
        if (last && reviews >= 2) priority = Math.min(priority, 30);
        priority -= Math.abs(q.level - level) * 35;
        return { q, score: priority + rng() * 15 };
      })
      .sort((a, b) => b.score - a.score);
    selected.push(choices[0].q.id);
    if (latest.has(choices[0].q.id)) reviews++;
  }
  // Interleave subjects, so a child alternates reading, counting and discovery.
  const order = [0, 3, 1, 4, 6, 2, 5, 7];
  return { day, round, questionIds: order.map((i) => selected[i]) };
}
export function dailyHistory(attempts, today = dayKey()) {
  const end = new Date(`${today}T12:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(d.getUTCDate() - 6 + i);
    const day = d.toISOString().slice(0, 10);
    const sessions = attempts.filter(
      (a) => a.missionId === DAILY_ID && a.day === day,
    );
    return { day, done: sessions.length > 0, count: sessions.length };
  });
}
