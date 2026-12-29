import { test } from "node:test";
import assert from "node:assert/strict";
import { isRenamed, peopleOf, questionWithNames, sameNames, withNames } from "../src/prenoms.js";
import { foundationQuestions, journeyBank } from "../src/foundations.js";
import { questionBank } from "../src/questionBank.js";
import { emptyProgress, validateProgress } from "../src/progress.js";
import { CHEERS, voiceTexts } from "../src/voix.js";

const family = peopleOf({ ...emptyProgress(), name: "Noé", friends: [{ name: "Alice", feminine: true }, { name: "Yanis", feminine: false }] });
const girls = ["Lou", "Alice", "Lina"].map((name) => ({ name, feminine: true }));

test("names, elisions and pronouns follow the family's choice", () => {
  for (const [people, before, after] of [
    [family, "Qu’est-ce qu’Idriss a ?", "Qu’est-ce que Yanis a ?"],
    [family, "Qu’est-ce qu’Enzo a vu ?", "Qu’est-ce qu’Alice a vu ?"],
    [girls, "Les syllabes de Taha, d’Enzo, d’Idriss.", "Les syllabes de Lou, d’Alice, de Lina."],
    [girls, "Idriss a 5 billes. Il en gagne 2. Combien en a-t-il maintenant ?", "Lina a 5 billes. Elle en gagne 2. Combien en a-t-elle maintenant ?"],
    [girls, "Pour finir sa fusée, Enzo veut 9 briques. Il en a déjà 5. Combien lui en manque-t-il ?", "Pour finir sa fusée, Alice veut 9 briques. Elle en a déjà 5. Combien lui en manque-t-il ?"],
    [girls, "Idriss tient 5 ballons. Le vent en emporte 2. Combien en reste-t-il ?", "Lina tient 5 ballons. Le vent en emporte 2. Combien en reste-t-il ?"],
    [girls, "Ta·ha met son man·teau, car il fait froid.", "Lou met son man·teau, car il fait froid."],
    [girls, "Enzo et Idriss se partagent 4 briques. Chacun en a autant. Combien en a chacun ?", "Alice et Lina se partagent 4 briques. Chacune en a autant. Combien en a chacune ?"],
    [family, "Il pleut. Que prend Idriss pour sortir ?", "Il pleut. Que prend Yanis pour sortir ?"],
    [girls, "Idriss est épaté !", "Lina est épatée !"],
  ]) assert.equal(withNames(before, people), after);
  // Échanger deux prénoms ne les mélange pas.
  const swapped = [family[0], { name: "Idriss", feminine: false }, { name: "Enzo", feminine: false }];
  assert.equal(withNames("Enzo aide Idriss.", swapped), "Idriss aide Enzo.");
  assert.ok(sameNames([{ name: "Lina" }, { name: "lina " }]) && !sameNames(girls));
});

test("with the original names every text, and so every recording, is unchanged", () => {
  const people = peopleOf(emptyProgress());
  for (const q of [...foundationQuestions, ...questionBank]) assert.deepEqual(questionWithNames(q, people), q);
});

test("no original name is left, and answers never change", () => {
  for (const q of journeyBank) {
    const renamed = questionWithNames(q, girls);
    const { ami, ...hands } = renamed.hands;
    assert.doesNotMatch(JSON.stringify({ ...renamed, id: "", hands }), /Taha|Enzo|Idriss|Ta·ha|En·zo|I·driss/, q.id);
    assert.equal(renamed.hands.target, q.hands.target);
    assert.deepEqual(renamed.hands.choices, q.hands.choices);
    voiceTexts(renamed).forEach((text, i) => assert.equal(isRenamed(text), text !== voiceTexts(q)[i], text));
  }
  for (const text of CHEERS) assert.doesNotMatch(withNames(text, girls), /Enzo|Idriss|explorateur/);
});

test("names are kept in the carnet, old carnets stay valid and bad names are refused", () => {
  const data = { ...emptyProgress(), feminine: true, friends: girls.slice(1) };
  assert.deepEqual(validateProgress(JSON.parse(JSON.stringify(data))), data);
  assert.ok(!("friends" in validateProgress(emptyProgress())));
  for (const friends of [[], girls, [girls[0], { name: " ", feminine: true }], [girls[0], { name: "a".repeat(41), feminine: true }], [girls[0], { name: "Lina" }]])
    assert.throws(() => validateProgress({ ...emptyProgress(), friends }));
});
