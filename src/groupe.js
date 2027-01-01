// Le jeu à plusieurs sur la télé : les règles, sans écran ni réseau. Le serveur les applique ;
// la télé et l'appareil de l'adulte affichent le même état.
import { RETIRED, THEMES, adventureQuestions, colorOf, colorStage, mixOf } from "./aventures.js";
import { OBJECTS, freeSlots, misfit } from "./constructions.js";

export const LENGTHS = [6, 10, 15];
export const MAX_PLAYERS = 8;
const KINDS = ["match", "bricks", "number", "clap", "paint", "beads", "tens"];
export const groupQuestions = adventureQuestions.filter((q) => KINDS.includes(q.hands.kind) && !RETIRED.has(q.id));
const byId = new Map(groupQuestions.map((q) => [q.id, q]));

/* ---------- Les phrases dites par la télé (enregistrées dans public/voix) ---------- */
const TURNS = { Taha: "À toi de jouer, Taha !", Enzo: "À toi de jouer, Enzo !", Idriss: "À toi de jouer, Idriss !" };
const ANY_TURN = "À toi de jouer !";
const ALL_TURN = "Tous ensemble !";
/** Le tour affiché, et sa version parlée : un prénom sans enregistrement n'est pas dit. */
export const turnText = (name) => (name ? `À toi de jouer, ${name} !` : ALL_TURN);
export const turnVoice = (name) => (name ? (Object.hasOwn(TURNS, name) ? TURNS[name] : ANY_TURN) : ALL_TURN);
export const SHOWN = "Voici la réponse. On continue !";
export const GROUP_CHEERS = ["Super ! Tu as trouvé !", "Oui ! C’est exactement ça !", "Génial, une brique de plus !", "Quelle belle découverte !"];
export const TEAM_CHEER = "Bravo à toute l’équipe !";
// Une télé ne se touche pas : ces consignes sont redites pour un groupe qui regarde.
const ON_TV = {
  "Écoute la syllabe. Touche la bonne brique.": "Écoute la syllabe. Quelle est la bonne brique ?",
  "Tape une fois sur le tambour pour chaque syllabe.": "Tape dans tes mains, une fois pour chaque syllabe.",
  "Dis le mot lentement, un morceau à la fois. Touche une brique pour l’entendre. Quel morceau entends-tu en premier ?": "Dis le mot lentement, un morceau à la fois. Quel morceau entends-tu en premier ?",
  "Lis une couleur à la fois. Touche une syllabe pour l’entendre, puis colle les morceaux.": "Lis d’abord une couleur, puis l’autre. Ensuite, colle les morceaux.",
  "Touche chaque image pour entendre son nom. Compare le tout premier morceau.": "Dis le nom de chaque image. Compare le tout premier morceau.",
  "Touche chaque image et écoute bien son nom. Le son peut se cacher au début, au milieu ou à la fin.": "Dis le nom de chaque image. Le son peut se cacher au début, au milieu ou à la fin.",
  "Lis la phrase, un mot après l’autre. Si c’est difficile, touche la phrase pour l’écouter en suivant avec ton doigt.": "Lis la phrase, un mot après l’autre. Les copains peuvent t’aider.",
  "Raconte l’histoire avec tes mots. Est-ce qu’on en a plus à la fin, ou moins ? Touche les dessins pour compter.": "Raconte l’histoire avec tes mots. Est-ce qu’on en a plus à la fin, ou moins ?",
  "Touche les briques une par une : elles vont chez chaque copain, à tour de rôle.": "Donne une brique à chaque copain, à tour de rôle, jusqu’à la dernière.",
  "Touche une place pour poser une bille. Compte à voix haute à chaque fois.": "Compte à voix haute, une bille à la fois.",
  "Pose deux couleurs sur le disque et fais-le tourner. Si ce n’est pas la bonne, essaie un autre mélange !": "Imagine le mélange de deux peintures. Si ce n’est pas la bonne couleur, essaie un autre mélange !",
  "Lis le début du mot, puis la fin. Touche le bouton Écouter si tu as besoin d’aide.": "Lis le début du mot, puis la fin.",
  "Fais tourner le disque pour voir la couleur, puis cherche l’image qui lui ressemble.": "Regarde la couleur du disque, puis cherche l’image qui lui ressemble.",
};
const onTv = (text) => (Object.hasOwn(ON_TV, text) ? ON_TV[text] : text);
export const groupTexts = [...Object.values(TURNS), ANY_TURN, ALL_TURN, SHOWN, TEAM_CHEER, ...Object.values(ON_TV)];

/* ---------- Les réponses ---------- */
// « bricks » : numéros des briques posées ; « paint » : noms des pots ; sinon un texte.
export const emptyAnswer = (h) => (["bricks", "paint"].includes(h.kind) ? [] : "");
export function goodAnswer(h, answer) {
  if (h.kind === "bricks")
    return Array.isArray(answer) && answer.length <= h.count && new Set(answer).size === answer.length &&
      answer.every((i) => Number.isInteger(i) && i >= 0 && i < h.bricks.length);
  if (h.kind === "paint") return Array.isArray(answer) && answer.length <= 2 && new Set(answer).size === answer.length && answer.every((p) => h.paints.includes(p));
  if (answer === "") return true;
  if (h.kind === "match") return h.choices.some((c) => c.value === answer);
  return typeof answer === "string" && /^\d{1,2}$/.test(answer);
}
export const isComplete = (h, answer) =>
  h.kind === "bricks" ? answer.length === h.count
    : h.kind === "paint" ? answer.length === 2
      : ["clap", "beads", "tens"].includes(h.kind) ? Number(answer) > 0 : answer !== "";
export const isRight = (h, answer) =>
  h.kind === "bricks" ? answer.map((i) => h.bricks[i]).join("-") === h.target
    : h.kind === "paint" ? mixOf(...answer) === h.result
      : ["number", "clap", "beads", "tens"].includes(h.kind) ? Number(answer) === Number(h.target) : answer === h.target;
/** La bonne réponse, sous la forme d'une réponse donnée. */
export function rightAnswer(h) {
  if (h.kind === "paint") return h.target.split("+");
  if (h.kind !== "bricks") return h.target;
  const used = [];
  for (const text of h.target.split("-")) used.push(h.bricks.findIndex((b, i) => b === text && !used.includes(i)));
  return used;
}
/** La bonne réponse écrite pour l'adulte. */
export const answerText = (h) =>
  h.kind === "match" ? h.choices.find((c) => c.value === h.target).label : h.kind === "paint" ? h.target.split("+").join(" + ")
    : h.kind === "bricks" ? h.target.split("-").join(h.format === "ranger" ? ", " : " · ") : h.target;

/* Compter ensemble : l'adulte fait avancer, la télé montre un dessin de plus à chaque fois. */
export function countMax(h) {
  const c = h.counters;
  if (!c) return 0;
  return c.operation === "plus" ? c.a + c.b : ["ecart", "manque"].includes(c.scene) ? c.a - c.b : c.a;
}

/* ---------- Le choix des questions ---------- */
const pickOne = (list, rnd) => list[Math.floor(rnd() * list.length)];
function choose({ theme, level, used, formats, colors }, rnd) {
  const all = groupQuestions.filter((q) => q.hands.theme === theme && q.hands.palier <= level);
  // D'abord les couleurs de base, puis le blanc et le noir, puis les mélanges de mélanges.
  const inOrder = theme === "couleurs" ? all.filter((q) => colorStage(colorOf(q)) <= colors) : all;
  // Jamais deux fois la même question tant qu'il en reste ; puis, si possible, un jeu différent, au palier choisi.
  let list = inOrder.filter((q) => !used.has(q.id));
  if (!list.length) {
    for (const q of inOrder) used.delete(q.id);
    list = inOrder;
  }
  for (const wish of [(q) => !formats.includes(q.hands.format), (q) => q.hands.palier === level || rnd() < 0.3]) {
    const better = list.filter(wish);
    if (better.length) list = better;
  }
  // Un jeu au hasard, puis une question : les familles nombreuses ne prennent pas toute la place.
  const format = pickOne([...new Set(list.map((q) => q.hands.format))], rnd);
  return pickOne(list.filter((q) => q.hands.format === format), rnd);
}
function ask(game, used, rnd) {
  const theme = game.themes[game.index % game.themes.length];
  const q = choose({ theme, level: game.level, used, formats: game.formats.slice(-5), colors: game.colors }, rnd);
  used.add(q.id);
  game.formats.push(q.hands.format);
  Object.assign(game, { phase: "question", questionId: q.id, theme, answer: emptyAnswer(q.hands), wrong: false, tries: 0, hint: false, shown: false, count: 0, step: game.step + 1 });
}

/* ---------- La partie ---------- */
const clean = (name) => String(name ?? "").replace(/[\p{Cc}<>]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
export class GroupError extends Error {}
export function createGame(wanted, used = new Set(), rnd = Math.random) {
  const players = [...new Set((Array.isArray(wanted?.players) ? wanted.players : []).slice(0, MAX_PLAYERS).map(clean).filter(Boolean))];
  const themes = THEMES.filter((t) => Array.isArray(wanted?.themes) && wanted.themes.includes(t));
  if (!players.length || !themes.length || !LENGTHS.includes(wanted.length) || ![1, 2, 3].includes(wanted.level))
    throw new GroupError("Partie invalide.");
  const object = Object.hasOwn(OBJECTS, wanted.object) ? wanted.object : pickOne(Object.keys(OBJECTS), rnd);
  for (let i = themes.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [themes[i], themes[j]] = [themes[j], themes[i]];
  }
  const game = { players, themes, level: wanted.level, length: wanted.length, object, index: 0, turn: 0, step: 0, replay: 0, colors: 0, formats: [], placed: [], chosen: null, why: "" };
  ask(game, used, rnd);
  return game;
}
// À plusieurs, une question pour tout le monde revient après chaque tour de table.
const seats = (game) => (game.players.length > 1 ? game.players.length + 1 : 1);
/** Le prénom de celui qui répond, ou null quand toute l'équipe cherche. */
export const playerOf = (game) => game.players[game.turn] ?? null;
const solved = (game) => {
  game.phase = "bravo";
  game.wrong = false;
  if (game.theme === "couleurs") game.colors++;
};

/* La construction finale : le téléphone passe de main en main, une brique chacun. */
function build(game, m) {
  const object = OBJECTS[game.object];
  const free = freeSlots(object, new Set(game.placed));
  const next = () => {
    game.turn = (game.turn + 1) % game.players.length;
    Object.assign(game, { chosen: null, why: "", tries: 0, step: game.step + 1 });
  };
  switch (m.a) {
    case "prendre":
      if (m.brick !== null && !free.includes(m.brick)) return false;
      Object.assign(game, { chosen: m.brick, why: "" });
      return true;
    case "poser":
      if (!free.includes(m.brick) || !free.includes(m.slot)) return false;
      game.why = misfit(object, m.brick, m.slot);
      if (game.why) {
        game.chosen = null;
        game.tries++;
        return true;
      }
      game.placed.push(m.slot);
      next();
      if (game.placed.length === object.pieces.length) game.phase = "fin";
      return true;
    case "ecouter":
      game.replay++;
      return true;
    case "joueur":
      if (game.players.length === 1) return false;
      next();
      return true;
    case "finir":
      game.placed = object.pieces.map((_, i) => i);
      next();
      game.phase = "fin";
      return true;
    default:
      return false;
  }
}
/** Applique un geste de l'adulte. Renvoie false si rien ne change. */
export function play(game, m, used = new Set(), rnd = Math.random) {
  // Un geste parti deux fois, ou en retard d'une question, ne compte pas.
  if (m.step !== game.step) return false;
  if (game.phase === "construire") return build(game, m);
  const h = byId.get(game.questionId).hands;
  const asking = game.phase === "question";
  switch (m.a) {
    case "reponse":
      if (!asking || !goodAnswer(h, m.value)) return false;
      game.answer = m.value;
      game.wrong = false;
      return true;
    case "valider":
      if (!asking || game.wrong || !isComplete(h, game.answer)) return false;
      if (isRight(h, game.answer)) solved(game);
      else {
        game.wrong = true;
        game.tries++;
      }
      return true;
    case "indice":
      if (!asking) return false;
      game.hint = true;
      return true;
    case "compter":
      if (!asking || !countMax(h)) return false;
      game.count = game.count >= countMax(h) ? 0 : game.count + 1;
      return true;
    case "ecouter":
      game.replay++;
      return true;
    case "autre":
      if (!asking) return false;
      ask(game, used, rnd);
      return true;
    case "montrer":
      if (!asking) return false;
      game.answer = rightAnswer(h);
      game.shown = true;
      solved(game);
      return true;
    case "joueur":
      if (!asking || seats(game) === 1) return false;
      game.turn = (game.turn + 1) % seats(game);
      return true;
    case "suivant":
      if (game.phase !== "bravo") return false;
      game.index++;
      game.turn = (game.turn + 1) % seats(game);
      if (game.index >= game.length) {
        // Les briques gagnées sont posées une par une, chacun son tour.
        Object.assign(game, { phase: "construire", turn: game.turn % game.players.length, tries: 0, step: game.step + 1 });
      } else ask(game, used, rnd);
      return true;
    default:
      return false;
  }
}
/** Combien de briques de l'objet sont posées après « done » défis. */
export const bricksAt = (game, done) => Math.floor((OBJECTS[game.object].pieces.length * done) / game.length);
/** Ce que les écrans reçoivent. */
export function gameView(game) {
  const { formats, colors, themes, questionId, ...rest } = game;
  const { id, prompt, hands } = byId.get(questionId);
  const done = game.index + (game.phase === "bravo" ? 1 : 0);
  return { ...rest, player: playerOf(game), question: { id, prompt: onTv(prompt), hands: { ...hands, demo: onTv(hands.demo) } }, bricks: bricksAt(game, done), before: bricksAt(game, game.index) };
}
