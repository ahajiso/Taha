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
export async function answerFoundation(dialog, q) {
  await dialog
    .getByRole("button", { name: "À moi d’essayer", exact: true })
    .click();
  const h = q.hands;
  if (h.kind === "quantity") {
    for (let i = 0; i < h.quantity; i++)
      await dialog
        .getByRole("button", { name: "Ajouter une bille", exact: true })
        .click();
  } else if (h.kind === "letter")
    await dialog
      .getByRole("button", { name: `Lettre ${h.target}`, exact: true })
      .click();
  else if (h.kind === "word") {
    for (const l of h.word)
      await dialog
        .locator(".gentle-word-bank")
        .getByRole("button", { name: l, exact: true })
        .click();
  } else if (h.kind === "sort") {
    for (const i of h.target.split(","))
      await dialog
        .getByRole("button", { name: `Bille ${Number(i) + 1}`, exact: true })
        .click();
  } else
    await dialog
      .getByRole("button", {
        name:
          h.kind === "color"
            ? `Couleur ${h.target}`
            : `Forme ${h.choices.find((c) => c.value === h.target).label}`,
        exact: true,
      })
      .click();
  await dialog
    .getByRole("button", { name: "Je regarde si cela correspond", exact: true })
    .click();
}
