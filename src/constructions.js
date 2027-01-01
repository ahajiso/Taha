// L'objet du jour : chaque défi réussi donne des briques, que l'enfant assemble quand la boîte est pleine.
export const COLORS = { r: "#d8463c", b: "#2f7fd0", j: "#f2b921", v: "#3f9d55", g: "#9aa3ad", n: "#39404a", o: "#ef8330", w: "#f4f4f0" };
/** Deux îles suffisent pour un objet ; les deux autres remplissent la boîte d'un second objet. */
export const STEPS_PER_OBJECT = 12;
export const OBJECTS_PER_DAY = 2;

// Une lettre par picot, de haut en bas. Comme en vrai, chaque brique doit tenir sur celles du dessous
// (vérifié par les tests). Les identifiants sont enregistrés dans le carnet : ne pas les changer.
const MODELS = {
  fusee: ["une fusée", "...rr...", "..rrrr..", "..wwww..", "..wbbw..", "..wbbw..", "..wjjw..", ".rwrrwr.", "rrwjjwrr", "gggggggg"],
  chateau: ["un château", "g.g..g.g", "ggg..ggg", "gbg..gbg", "gggggggg", "ggjggjgg", "gggnnggg", "gggnnggg", "vvvvvvvv"],
  robot: ["un robot", "..j..j..", ".gggggg.", ".gwggwg.", ".ggrrgg.", "b.gggg.b", "bbbbbbbb", "..bjjb..", "..bggb..", "..bbbb..", ".nn..nn."],
  dinosaure: ["un dinosaure", ".....vvvv", ".....vnvv", ".....vvww", "...o.vvv.", "vo.vovv..", "vvvvvvjj.", ".vvvvvjj.", "..vvvvv..", "..vv.vv..", "..nn.nn.."],
  voiture: ["une voiture", "...rrrr...", "..rbbrbr..", "..rbbrbr..", "rrrrrrrrrr", "jrrrrrrrrw", "ngn....ngn"],
  bateau: ["un bateau", "....j.....", "....n.....", "...wnr....", "..wwnrr...", ".wwwnrrr..", "oooooooooo", ".oowoowoo.", "..oooooo..", "bbbbbbbbbb"],
  maison: ["une maison", "....rr.n..", "...rrrrn..", "..rrrrrr..", ".rrrrrrrr.", ".jjjjjjjj.", ".jbbjjbbj.", ".jbbjnnjj.", ".jjjjnnjj.", "vvvvvvvvvv"],
  sapin: ["un sapin", "....j....", "....v....", "...vvv...", "..vvrvv..", "...vvv...", "..vvvbv..", ".vjvvvvv.", "vvvvvvrvv", "rrjbnbjrr"],
  train: ["un train", ".ww.......", "..n...rrrr", "..n...rbbr", "rrrr..rbbr", "rrjrrrrrrr", "rrrrrrrrrr", ".nn.nn.nn.", "gggggggggg"],
  "sous-marin": ["un sous-marin", "....gg....", "....g.....", "...jjjj...", ".jjjjjjjj.", "jjbjjbjjbj", "jjjjjjjjjj", ".jjrrrrjj.", "bbbbbbbbbb", "bwbbbbwbbb"],
  girafe: ["une girafe", ".n.n....", ".jjj....", "jjnj....", "jjjj....", "..jo....", "..jj....", "..oj....", "..jjjjj.", "..jojjo.", "..jjojj.", "..j.j.j.", "..n.n.n.", "vvvvvvvv"],
  pompiers: ["un camion de pompiers", "ggggggg.b.", "rrrrrrrrrr", "rwrwrwrbbr", "rrrrrrrbbr", "jjjjjjjjjj", "rrrrrrrrrr", ".nn.nn.nn."],
  tracteur: ["un tracteur", "......n...", ".rrrr.n...", ".vbbv.n...", ".vbbv.n...", ".vvvvvvvv.", ".vvvvvvvj.", "nnnnvvvvv.", "njjnn.nnn.", "nnnnn.njn."],
  pingouin: ["un pingouin", "..nnnn..", ".nnnnnn.", ".nwnnwn.", ".nnoonn.", "nnwwwwnn", "nnwwwwnn", "nnwwwwnn", ".nwwwwn.", ".oo..oo."],
  phare: ["un phare", "...jj...", "..rrrr..", "..njjn..", ".nnnnnn.", "..rrrr..", "..wbbw..", "..rrrr..", ".wwwwww.", ".rrnnrr.", ".wwnnww.", "gggggggg", "bbbbbbbb"],
};
const SPLITS = { 5: [[3, 2], [2, 3]], 6: [[4, 2], [2, 4], [3, 3]], 7: [[4, 3], [3, 4]], 8: [[4, 4], [2, 4, 2]], 9: [[4, 3, 2], [2, 4, 3]], 10: [[4, 2, 4], [2, 4, 4], [4, 4, 2]] };
const holds = (piece, below) => !below || [...below.slice(piece.x, piece.x + piece.w)].some((c) => c !== ".");
/** Les briques d'un modèle, de bas en haut : de 1 à 4 picots, à joints décalés quand c'est possible. */
function cut(rows) {
  const pieces = [];
  for (let y = rows.length - 1; y >= 0; y--)
    for (const run of rows[y].matchAll(/([^.])\1*/g)) {
      const options = (SPLITS[run[0].length] || [[run[0].length]]).map((widths) => {
        let x = run.index;
        return widths.map((w) => ({ x: (x += w) - w, y, w, c: run[1] }));
      });
      const solid = options.filter((o) => o.every((p) => holds(p, rows[y + 1])));
      pieces.push(...(solid.length ? solid[y % solid.length] : options[0]));
    }
  return pieces;
}
export const OBJECTS = Object.fromEntries(
  Object.entries(MODELS).map(([id, [name, ...rows]]) => [id, { id, name, rows, cols: rows[0].length, pieces: cut(rows) }]),
);
const IDS = Object.keys(OBJECTS);

/** Les boîtes d'un jour, selon le nombre de défis réussis et les objets déjà construits. */
export function dayBoxes(day, steps, constructions = []) {
  const first = Math.floor(Date.parse(day) / 86400000);
  return Array.from({ length: OBJECTS_PER_DAY }, (_, n) => {
    const object = OBJECTS[IDS[(first + n * Math.floor(IDS.length / 2)) % IDS.length]];
    const done = Math.max(0, Math.min(STEPS_PER_OBJECT, steps - n * STEPS_PER_OBJECT));
    const bricks = object.pieces.slice(0, bricksAfter(object, done));
    return {
      day,
      object,
      bricks,
      missing: STEPS_PER_OBJECT - done,
      ready: done === STEPS_PER_OBJECT,
      built: constructions.some((c) => c.day === day && c.object === object.id),
    };
  });
}
const bricksAfter = (object, done) => Math.floor((object.pieces.length * done) / STEPS_PER_OBJECT);
/** Les briques gagnées par le défi numéro « step » de la journée (à partir de 0). */
export function bricksWon(day, step) {
  const box = dayBoxes(day, 0)[Math.floor(step / STEPS_PER_OBJECT)];
  if (!box) return [];
  const at = step % STEPS_PER_OBJECT;
  return box.object.pieces.slice(bricksAfter(box.object, at), bricksAfter(box.object, at + 1));
}
export const dayBefore = (day) => new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);

/* Les phrases dites pendant la construction (enregistrées dans public/voix). */
export const goalText = (object) => `Tu vas construire ${object.name} !`;
export const builtText = (object) => `Bravo ! Tu as construit ${object.name} !`;
export const BOX_FULL = "Ta boîte de briques est pleine ! Tu peux construire !";
export const BUILD_HELP = "Regarde le modèle et commence par le bas.";
export const TOO_LONG = "Cette brique est trop longue pour cette place.";
export const TOO_SHORT = "Cette brique est trop courte pour cette place.";
export const WRONG_COLOR = "Regarde bien la couleur sur le modèle.";
/** Les places libres de l'étage en cours : on construit de bas en haut. « placed » est un Set de numéros de briques. */
export function freeSlots({ pieces }, placed) {
  const next = pieces.find((_, i) => !placed.has(i));
  return next ? pieces.flatMap((p, i) => (p.y === next.y && !placed.has(i) ? [i] : [])) : [];
}
/** Pourquoi cette brique ne va pas à cette place ; vide si elle convient. */
export function misfit({ pieces }, brick, slot) {
  const a = pieces[brick], b = pieces[slot];
  return a.w > b.w ? TOO_LONG : a.w < b.w ? TOO_SHORT : a.c !== b.c ? WRONG_COLOR : "";
}
export const buildTexts = [
  ...Object.values(OBJECTS).flatMap((o) => [goalText(o), builtText(o)]),
  BOX_FULL, BUILD_HELP, TOO_LONG, TOO_SHORT, WRONG_COLOR,
];
