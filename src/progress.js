import {
  needsResponse,
  validResponse,
  answerForResponse,
  assessedQuestions,
} from "./responses.js";
import { missions } from "./data.js";
import {
  DAILY_ID,
  DAILY_SIZE,
  validDay,
  attemptQuestions,
  dailyMission,
} from "./daily.js";
import { questionById } from "./questionBank.js";
export const STORAGE_KEY = "taha-explorateurs-v1";
export const emptyProgress = () => ({ version: 1, name: "Taha", attempts: [] });
const missionById = new Map(missions.map((m) => [m.id, m]));
export function validateProgress(value) {
  if (
    !value ||
    value.version !== 1 ||
    typeof value.name !== "string" ||
    !value.name.trim() ||
    value.name.length > 40 ||
    !Array.isArray(value.attempts) ||
    value.attempts.length > 100000
  )
    throw new Error("Ce fichier n’est pas une sauvegarde valide.");
  const ids = new Set();
  for (const a of value.attempts) {
    const isDaily = a?.missionId === DAILY_ID;
    const validDaily =
      isDaily &&
      validDay(a.day) &&
      Number.isInteger(a.round) &&
      a.round >= 0 &&
      a.round <= 9 &&
      Array.isArray(a.questionIds) &&
      a.questionIds.length === DAILY_SIZE &&
      new Set(a.questionIds).size === DAILY_SIZE &&
      a.questionIds.every((id) => questionById.has(id));
    const m = validDaily ? dailyMission(a) : missionById.get(a?.missionId);
    if (
      !m ||
      typeof a.id !== "string" ||
      !a.id ||
      a.id.length > 128 ||
      ids.has(a.id) ||
      typeof a.date !== "string" ||
      !Number.isFinite(Date.parse(a.date)) ||
      !Array.isArray(a.answers) ||
      a.answers.length !== m.questions.length ||
      !a.answers.every(
        (v, i) =>
          Number.isInteger(v) && v >= 0 && v < m.questions[i].options.length,
      )
    )
      throw new Error("Cette sauvegarde contient une activité invalide.");
    if (
      a.responses !== undefined &&
      (!Array.isArray(a.responses) ||
        a.responses.length !== a.answers.length ||
        a.responses.some(
          (r) => r !== null && (typeof r !== "string" || r.length > 240),
        ))
    )
      throw new Error("Cette sauvegarde contient une réponse écrite invalide.");
    m.questions.forEach((q, i) => {
      if (
        needsResponse(q) &&
        (!validResponse(q, a.responses?.[i]) ||
          answerForResponse(q, a.responses[i]) !== a.answers[i])
      )
        throw new Error(
          "Cette sauvegarde contient une réponse écrite invalide.",
        );
    });
    ids.add(a.id);
  }
  if (
    value.dailyPlans !== undefined &&
    (!Array.isArray(value.dailyPlans) ||
      value.dailyPlans.length > 100000 ||
      value.dailyPlans.some(
        (p, i, list) =>
          !p ||
          !validDay(p.day) ||
          !Number.isInteger(p.round) ||
          p.round < 0 ||
          p.round > 9 ||
          !Array.isArray(p.questionIds) ||
          p.questionIds.length !== DAILY_SIZE ||
          new Set(p.questionIds).size !== DAILY_SIZE ||
          p.questionIds.some((id) => !questionById.has(id)) ||
          list.findIndex(
            (other) => other.day === p.day && other.round === p.round,
          ) !== i,
      ))
  )
    throw new Error("Cette sauvegarde contient une séance invalide.");
  return {
    ...(value.dailyPlans !== undefined
      ? {
          dailyPlans: value.dailyPlans.map((p) => ({
            day: p.day,
            round: p.round,
            questionIds: [...p.questionIds],
          })),
        }
      : {}),
    version: 1,
    name: value.name.trim(),
    attempts: value.attempts.map((a) => ({
      id: a.id,
      missionId: a.missionId,
      date: a.date,
      answers: [...a.answers],
      ...(a.responses ? { responses: [...a.responses] } : {}),
      ...(a.missionId === DAILY_ID
        ? { day: a.day, round: a.round, questionIds: [...a.questionIds] }
        : {}),
    })),
  };
}
export function scoreAttempt(attempt) {
  const m = attemptMission(attempt);
  return attempt.answers.reduce(
    (score, answer, i) =>
      score +
      Number(
        m.questions[i].mode !== "creative" && answer === m.questions[i].answer,
      ),
    0,
  );
}
export function starsFor(attempt) {
  const ratio =
    scoreAttempt(attempt) /
    Math.max(1, assessedQuestions(attemptMission(attempt).questions));
  return ratio === 1 ? 3 : ratio >= 0.5 ? 2 : 1;
}
export function missionStats(attempts, missionId) {
  const entries = attempts.filter((a) => a.missionId === missionId);
  return {
    count: entries.length,
    stars: Math.max(0, ...entries.map(starsFor)),
    best: Math.max(0, ...entries.map(scoreAttempt)),
  };
}
export function attemptMission(a) {
  return a.missionId === DAILY_ID
    ? dailyMission(a)
    : missionById.get(a.missionId);
}
export function totalStars(attempts) {
  const dailyBest = new Map();
  for (const a of attempts.filter((a) => a.missionId === DAILY_ID)) {
    const key = `${a.day}:${a.round}`;
    dailyBest.set(key, Math.max(dailyBest.get(key) || 0, starsFor(a)));
  }
  return (
    [...dailyBest.values()].reduce((n, v) => n + v, 0) +
    missions.reduce((sum, m) => sum + missionStats(attempts, m.id).stars, 0)
  );
}
export function completedCount(attempts) {
  return new Set(
    attempts.filter((a) => a.missionId !== DAILY_ID).map((a) => a.missionId),
  ).size;
}
export function getBadges(attempts) {
  return [
    {
      id: "first",
      name: "Premier pas",
      description: "Terminer ta première mission",
      unlocked: attempts.length > 0,
      icon: "flag",
    },
    {
      id: "curious",
      name: "Curieux de tout",
      description: "Explorer trois matières différentes",
      unlocked:
        new Set(
          attempts.flatMap((a) => attemptQuestions(a).map((q) => q.subject)),
        ).size >= 3,
      icon: "compass",
    },
    {
      id: "star",
      name: "Petite étoile",
      description: "Réunir 10 étoiles",
      unlocked: totalStars(attempts) >= 10,
      icon: "star",
    },
    {
      id: "explorer",
      name: "Grand explorateur",
      description: "Terminer les 10 missions du CP",
      unlocked: completedCount(attempts) === missions.length,
      icon: "trophy",
    },
  ];
}
