import { missions } from "./data.js";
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
    const m = missionById.get(a?.missionId);
    if (
      !m ||
      typeof a.id !== "string" ||
      !a.id ||
      a.id.length > 128 ||
      ids.has(a.id) ||
      !Number.isFinite(Date.parse(a.date)) ||
      !Array.isArray(a.answers) ||
      a.answers.length !== m.questions.length ||
      !a.answers.every(
        (v, i) =>
          Number.isInteger(v) && v >= 0 && v < m.questions[i].options.length,
      )
    )
      throw new Error("Cette sauvegarde contient une activité invalide.");
    ids.add(a.id);
  }
  return {
    version: 1,
    name: value.name.trim(),
    attempts: value.attempts.map((a) => ({
      id: a.id,
      missionId: a.missionId,
      date: a.date,
      answers: [...a.answers],
    })),
  };
}
export function scoreAttempt(attempt) {
  const m = missionById.get(attempt.missionId);
  return attempt.answers.reduce(
    (score, answer, i) => score + Number(answer === m.questions[i].answer),
    0,
  );
}
export function starsFor(attempt) {
  const ratio =
    scoreAttempt(attempt) / missionById.get(attempt.missionId).questions.length;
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
export function totalStars(attempts) {
  return missions.reduce(
    (sum, m) => sum + missionStats(attempts, m.id).stars,
    0,
  );
}
export function completedCount(attempts) {
  return new Set(attempts.map((a) => a.missionId)).size;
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
        new Set(attempts.map((a) => missionById.get(a.missionId).subject))
          .size >= 3,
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
