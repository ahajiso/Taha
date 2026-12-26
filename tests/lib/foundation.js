// Répond à une activité « hands » comme le ferait un enfant. Les sons sont coupés dans ces
// tests (muteVoice) : les réponses s'affichent donc sans attendre la fin de la question.
import { mixOf } from "../../src/aventures.js";
export const muteVoice = (page) =>
  page.addInitScript(() => localStorage.setItem("taha-sons-coupes", "1"));
export async function giveAnswer(dialog, q, answer = q.hands.target) {
  const h = q.hands;
  const button = (name) => dialog.getByRole("button", { name, exact: true });
  if (h.kind === "match") await dialog.locator(".match-options").getByRole("button", { name: h.choices.find((c) => c.value === answer).label, exact: true }).click();
  else if (h.kind === "bricks") {
    for (const text of answer.split("-"))
      await dialog.locator(".brick-box").getByRole("button", { name: text, exact: true }).and(dialog.locator("button:enabled")).first().click();
  } else if (h.kind === "number") for (const d of answer) await button(`Chiffre ${d}`).click();
  else if (h.kind === "beads") {
    while (await dialog.locator(".quantity-tray .filled").count()) await dialog.locator(".quantity-tray .filled").first().click();
    for (let i = 0; i < Number(answer); i++) await dialog.locator(".quantity-tray .empty").first().click();
  } else if (h.kind === "tens") {
    while (await dialog.locator(".ten-bar, .unit-cube").count()) await dialog.locator(".ten-bar, .unit-cube").first().click();
    for (let i = 0; i < Math.floor(answer / 10); i++) await button("➕ Une barre de dix").click();
    for (let i = 0; i < answer % 10; i++) await button("➕ Une brique").click();
  } else if (h.kind === "clap") for (let i = 0; i < Number(answer); i++) await button("Taper sur le tambour").click();
  else if (h.kind === "paint") for (const name of answer.split("+")) await button(`Peinture ${name}`).click();
  else if (h.kind === "trace") await button("J’ai essayé sur papier").click();
  else throw new Error(`Activité inconnue : ${h.kind}`);
  await dialog.locator(".gentle-primary").click();
}
export const wrongAnswer = (q) => {
  const h = q.hands;
  if (h.kind === "match") return h.choices.find((c) => c.value !== h.target).value;
  if (h.kind === "bricks") return h.bricks.slice(0, h.count).join("-") === h.target ? [...h.bricks].reverse().slice(0, h.count).join("-") : h.bricks.slice(0, h.count).join("-");
  if (h.kind === "paint") return h.paints.flatMap((a, i) => h.paints.slice(i + 1).map((b) => [a, b])).find(([a, b]) => mixOf(a, b) !== h.result).join("+");
  return String(Number(h.target) + 1);
};
