export const needsResponse = (q) =>
  ["input", "order", "creative", "hands"].includes(q.mode);
export const normalizeResponse = (value) =>
  String(value)
    .normalize("NFC")
    .toLocaleLowerCase("fr-FR")
    .replace(/[’‘]/g, "'")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
export function parseHandsResponse(q, response) {
  try {
    const value = JSON.parse(response);
    return value &&
      String(value.value) === q.hands.target &&
      Number.isInteger(value.tries) &&
      value.tries >= 0 &&
      value.tries <= 50 &&
      typeof value.helped === "boolean"
      ? value
      : null;
  } catch {
    return null;
  }
}
export function answerForResponse(q, response) {
  if (q.mode === "hands")
    return parseHandsResponse(q, response)
      ? q.answer
      : (q.answer + 1) % q.options.length;
  if (q.mode === "creative") return q.answer;
  const expected = q.options[q.answer];
  const correct =
    q.inputKind === "number"
      ? /^\d{1,3}$/.test(response.trim()) &&
        Number(response.trim()) === Number(expected)
      : normalizeResponse(response) === normalizeResponse(expected);
  return correct ? q.answer : (q.answer + 1) % q.options.length;
}
export function validResponse(q, response) {
  return (
    (q.mode !== "hands" || !!parseHandsResponse(q, response)) &&
    typeof response === "string" &&
    response.trim().length > 0 &&
    response.length <= 240 &&
    (!needsResponse(q) || answerForResponse(q, response) >= 0)
  );
}
export const assessedQuestions = (questions) =>
  questions.filter((q) => !["creative", "hands"].includes(q.mode)).length;
