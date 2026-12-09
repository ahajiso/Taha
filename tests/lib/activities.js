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
  if (["quantity", "story"].includes(h.kind)) {
    for (let i = 0; i < h.quantity; i++)
      await dialog
        .getByRole("button", {
          name: h.kind === "story" ? "Ajouter un objet" : "Ajouter une bille",
          exact: true,
        })
        .click();
  } else if (h.kind === "tens") {
    for (let i = 0; i < Math.floor(h.quantity / 10); i++)
      await dialog.getByRole("button", { name: "➕ Un paquet de dix", exact: true }).click();
    for (let i = 0; i < h.quantity % 10; i++)
      await dialog.getByRole("button", { name: "➕ Un cube", exact: true }).click();
  } else if (h.kind === "clap") {
    for (let i = 0; i < Number(h.target); i++)
      await dialog.getByRole("button", { name: "Taper sur le tambour", exact: true }).click();
  } else if (h.kind === "trace") {
    const box = await dialog.locator(".letter-trace").boundingBox();
    const mouse = dialog.page().mouse;
    await mouse.move(box.x + 30, box.y + 70);
    await mouse.down();
    await mouse.move(box.x + 110, box.y + 100, { steps: 8 });
    await mouse.up();
  } else if (h.kind === "match") {
    await dialog
      .getByRole("button", {
        name: h.choices.find((c) => c.value === h.target).label,
        exact: true,
      })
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
        .and(dialog.locator("button:enabled"))
        .first()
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
