import assert from "node:assert/strict";
import { test } from "node:test";
import { OBJECTS, TOO_LONG, TOO_SHORT, WRONG_COLOR, freeSlots, misfit } from "../src/constructions.js";
import { colorOf, colorStage } from "../src/aventures.js";
import {
  GroupError, answerText, countMax, createGame, emptyAnswer, gameView, goodAnswer, groupQuestions, isComplete, isRight, play, rightAnswer, turnVoice,
} from "../src/groupe.js";

const wish = { players: ["Taha", "Enzo"], themes: ["compter", "lettres", "observer", "couleurs"], level: 1, length: 10, object: "fusee" };
const questionOf = (game) => gameView(game).question;
const solve = (game, used) => {
  play(game, { a: "reponse", step: game.step, value: rightAnswer(questionOf(game).hands) }, used);
  play(game, { a: "valider", step: game.step }, used);
  assert.equal(game.phase, "bravo");
};

test("every group question can be answered by the adult, and only the right answer is accepted", () => {
  assert.ok(groupQuestions.length > 500);
  for (const { id, hands: h } of groupQuestions) {
    const right = rightAnswer(h);
    assert.ok(goodAnswer(h, emptyAnswer(h)) && !isComplete(h, emptyAnswer(h)), id);
    assert.ok(goodAnswer(h, right) && isComplete(h, right) && isRight(h, right), id);
    assert.ok(answerText(h), id);
    if (h.kind === "match") assert.ok(h.choices.filter((c) => isRight(h, c.value)).length === 1, id);
    if (h.counters) assert.ok(countMax(h) > 0, id);
  }
});

test("nothing shown on the TV asks the children to touch it", () => {
  for (const q of groupQuestions) {
    const game = { ...createGame(wish), questionId: q.id };
    const { prompt, hands } = questionOf(game);
    assert.doesNotMatch(`${prompt} ${hands.demo}`, /\btouche|bouton/i, q.id);
  }
});

test("a game gives everyone a turn, varies the islands and always finishes the object", () => {
  const used = new Set();
  const game = createGame(wish, used);
  const turns = [], themes = [], ids = [];
  while (game.phase !== "construire") {
    turns.push(gameView(game).player);
    themes.push(game.theme);
    ids.push(game.questionId);
    solve(game, used);
    play(game, { a: "suivant", step: game.step }, used);
  }
  assert.deepEqual(turns.slice(0, 6), ["Taha", "Enzo", null, "Taha", "Enzo", null]);
  assert.equal(new Set(themes.slice(0, 4)).size, 4);
  assert.equal(new Set(ids).size, 10);
  assert.equal(gameView(game).bricks, OBJECTS.fusee.pieces.length);
});

test("the won bricks are put down one each, from the bottom, and every object can be finished", () => {
  for (const object of Object.values(OBJECTS)) {
    const game = { ...createGame({ ...wish, players: ["Taha", "Enzo", "Idriss"], object: object.id }), phase: "construire", turn: 0 };
    for (let n = 0; n < object.pieces.length; n++) {
      assert.equal(gameView(game).player, ["Taha", "Enzo", "Idriss"][n % 3]);
      const [slot] = freeSlots(object, new Set(game.placed));
      const { step } = game;
      assert.ok(play(game, { a: "prendre", step, brick: slot }));
      assert.ok(play(game, { a: "poser", step, brick: slot, slot }));
      assert.equal(play(game, { a: "poser", step, brick: slot, slot }), false, "un double appui ne joue pas pour le suivant");
    }
    assert.equal(game.phase, "fin");
  }
});

test("a brick that does not fit stays in the box, and the same child tries again", () => {
  const object = OBJECTS.train;
  const game = { ...createGame({ ...wish, object: "train" }), phase: "construire", turn: 0 };
  const top = object.pieces.length - 1;
  assert.equal(play(game, { a: "poser", step: game.step, brick: top, slot: top }), false, "on commence par le bas");
  assert.equal(play(game, { a: "prendre", step: game.step, brick: "0" }), false);
  const free = freeSlots(object, new Set());
  const [brick, slot] = free.flatMap((a) => free.map((b) => [a, b])).find(([a, b]) => misfit(object, a, b));
  play(game, { a: "poser", step: game.step, brick, slot });
  assert.ok([TOO_LONG, TOO_SHORT, WRONG_COLOR].includes(game.why));
  assert.deepEqual([game.placed.length, game.tries, game.turn], [0, 1, 0]);
  play(game, { a: "joueur", step: game.step });
  assert.deepEqual([game.turn, game.why, game.tries], [1, "", 0]);
  play(game, { a: "finir", step: game.step });
  assert.deepEqual([game.phase, game.placed.length], ["fin", object.pieces.length]);
});

test("base colours come before black and white, then mixes of mixes", () => {
  for (let i = 0; i < 20; i++) {
    const used = new Set();
    const game = createGame({ ...wish, themes: ["couleurs"], level: 3, length: 6 }, used);
    for (let n = 0; game.phase !== "construire"; n++) {
      assert.ok(colorStage(colorOf(questionOf(game))) <= n);
      solve(game, used);
      play(game, { a: "suivant", step: game.step }, used);
    }
  }
});

test("a wrong answer stays on screen, can be changed, and late or repeated taps are ignored", () => {
  const game = createGame({ ...wish, themes: ["observer"] });
  const { hands: h } = questionOf(game);
  const step = game.step;
  assert.equal(play(game, { a: "valider", step }), false);
  assert.equal(play(game, { a: "reponse", step, value: "n’importe quoi" }), false);
  play(game, { a: "reponse", step, value: h.choices.find((c) => c.value !== h.target).value });
  assert.equal(play(game, { a: "valider", step }), true);
  assert.deepEqual([game.phase, game.wrong, game.tries], ["question", true, 1]);
  assert.equal(play(game, { a: "valider", step }), false, "un double appui ne compte pas deux erreurs");
  solve(game);
  assert.equal(play(game, { a: "suivant", step: step - 1 }), false);
  assert.equal(play(game, { a: "suivant", step }), true);
  assert.equal(play(game, { a: "suivant", step }), false);
  assert.equal(game.index, 1);
});

test("the adult can change the question or the player, count, and show the answer", () => {
  const game = createGame({ ...wish, themes: ["compter"] });
  const first = game.questionId;
  play(game, { a: "autre", step: game.step });
  assert.notEqual(game.questionId, first);
  assert.equal(game.index, 0);
  play(game, { a: "joueur", step: game.step });
  assert.equal(gameView(game).player, "Enzo");
  game.questionId = groupQuestions.find((q) => q.hands.counters).id;
  assert.equal(play(game, { a: "compter", step: game.step }), true);
  assert.equal(game.count, 1);
  play(game, { a: "montrer", step: game.step });
  assert.deepEqual([game.phase, game.shown], ["bravo", true]);
});

test("unusable settings are refused and names are cleaned", () => {
  for (const bad of [null, {}, { ...wish, players: ["  "] }, { ...wish, themes: ["x"] }, { ...wish, length: 1000 }, { ...wish, level: 9 }])
    assert.throws(() => createGame(bad), GroupError);
  const game = createGame({ ...wish, players: [" <b>Léa ", "Léa", "bLéa"], object: "__proto__" });
  assert.deepEqual(game.players, ["bLéa", "Léa"]);
  assert.ok(OBJECTS[game.object]);
  assert.equal(turnVoice("constructor"), turnVoice("Léa"));
});

test("the TV address sent to a Chromecast is a plain web address, or nothing", async () => {
  const { tvAddress } = await import("../server/tele.js");
  assert.equal(tvAddress("http://192.168.1.20:8788"), "http://192.168.1.20:8788/");
  assert.equal(tvAddress("https://mac.ts.net:10000/?cle=abc"), "https://mac.ts.net:10000/?cle=abc");
  for (const bad of [undefined, "", "192.168.1.20", "javascript:alert(1)"]) assert.equal(tvAddress(bad), "");
});

test("from the Internet a screen needs the secret key, and no open screen ever receives it", async () => {
  const { createTele } = await import("../server/tele.js");
  const join = (tele, ...args) => {
    const res = { status: 0, sent: "", writeHead(n) { this.status = n; return this; }, write(t) { this.sent += t; }, end() {}, on() {} };
    tele.follow({}, res, ...args);
    return res;
  };
  const tele = createTele("https://mac.ts.net:10000/?cle=secret", "secret");
  for (const key of [undefined, "", "faux"]) assert.equal(join(tele, true, "internet", key).status, 404);
  for (const screen of [join(tele, true, "internet", "secret"), join(tele, false, "maison"), join(tele, true, "maison")]) {
    assert.equal(screen.status, 200);
    assert.doesNotMatch(screen.sent, /secret/);
  }
  assert.match(join(tele, false).sent, /cle=secret/);
  tele.close();
  const closed = createTele("", "");
  assert.equal(join(closed, true, "internet", "").status, 404);
  closed.close();
});
