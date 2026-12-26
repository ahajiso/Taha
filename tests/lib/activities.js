export async function answerActivity(dialog, q) {
  if (q.mode === "science")
    await dialog
      .getByRole("button", {
        name: "J’ai observé, à moi de jouer",
        exact: true,
      })
      .click();
  if (q.mode === "order") {
    for (const word of q.options[q.answer].split(" "))
      await dialog
        .locator(".word-bank")
        .getByRole("button", { name: word, exact: true })
        .click();
    await dialog
      .getByRole("button", { name: "Vérifier ma phrase", exact: true })
      .click();
  } else if (q.mode === "input" || q.mode === "creative") {
    await dialog
      .getByRole("textbox")
      .fill(
        q.mode === "creative"
          ? "Le petit renard découvre une étoile."
          : q.options[q.answer],
      );
    await dialog
      .getByRole("button", {
        name: q.mode === "creative" ? "J’ai terminé" : "Vérifier ma réponse",
        exact: true,
      })
      .click();
  } else
    await dialog
      .getByRole("button", {
        name: `${String.fromCharCode(65 + q.answer)} ${q.options[q.answer]}`,
        exact: true,
      })
      .click();
}
