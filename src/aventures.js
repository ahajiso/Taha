// v7 : la question d'abord, jamais la réponse avant ; lecture centrée sur les syllabes ;
// Enzo et Idriss, les copains de Taha ; atelier des mélanges de couleurs.
// Les identifiants publiés ne doivent jamais être réécrits.

const plain = (t) =>
  String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const hash = (text) => {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
};
const mixed = (list, seed) =>
  [...list].map((v, i) => [hash(`${seed}/${i}`), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const FRIENDS = ["Taha", "Enzo", "Idriss"];
const friendOf = (id) => FRIENDS[hash(id) % 3];

const SUBJECTS = {
  compter: ["maths", "🔵"],
  lettres: ["francais", "🔤"],
  observer: ["monde", "🟡"],
  couleurs: ["arts", "🎨"],
};
export const adventureQuestions = [];
// format : famille d'exercice. Le parcours du jour ne prend jamais deux fois la même.
function make(format, id, theme, skill, title, prompt, level, objectif, hands) {
  const full = `base-v7-${format}-${plain(id)}`;
  adventureQuestions.push({
    id: full,
    subject: SUBJECTS[theme][0],
    skill,
    level,
    mode: "hands",
    prompt,
    options: ["Activité réalisée", "À reprendre", "Avec un adulte"],
    answer: 0,
    explanation: "Tu as essayé et observé. Tu peux recommencer quand tu veux.",
    art: { type: "picture", symbol: SUBJECTS[theme][1] },
    hands: { ami: friendOf(full), ...hands, format, theme, title, palier: level, objectif },
  });
}
const option = (value, extra = {}) => ({ value: String(value), label: String(value), ...extra });

/* ---------- Les mots, découpés en syllabes ---------- */
// Uniquement des mots sans e muet final : on entend autant de syllabes qu'on en lit.
// « s-z » : une syllabe ne se dit pas comme elle s’écrit (maison) ou prête à rire. Ces mots servent d'images, pas aux jeux de syllabes.
export const WORDS = [
  // Palier 1 : syllabes simples et premiers sons complexes
  ["moto", "🏍️", "mo-to", 1], ["vélo", "🚲", "vé-lo", 1], ["bébé", "👶", "bé-bé", 1], ["robot", "🤖", "ro-bot", 1],
  ["souris", "🐭", "sou-ris", 1], ["hibou", "🦉", "hi-bou", 1], ["kiwi", "🥝", "ki-wi", 1],
  ["panda", "🐼", "pan-da", 1], ["lapin", "🐰", "la-pin", 1], ["sapin", "🎄", "sa-pin", 1], ["mouton", "🐑", "mou-ton", 1],
  ["cochon", "🐷", "co-chon", 1], ["savon", "🧼", "sa-von", 1], ["ballon", "🎈", "bal-lon", 1], ["melon", "🍈", "me-lon", 1],
  ["canard", "🦆", "ca-nard", 1], ["renard", "🦊", "re-nard", 1], ["cheval", "🐴", "che-val", 1], ["judo", "🥋", "ju-do", 1],
  ["yoyo", "🪀", "yo-yo", 1], ["radio", "📻", "ra-dio", 1], ["métro", "🚇", "mé-tro", 1], ["fusée", "🚀", "fu-sée", 1, "s-z"],
  // Palier 2 : au, eau, an, on, ou, ai
  ["château", "🏰", "châ-teau", 2], ["bateau", "⛵", "ba-teau", 2], ["gâteau", "🎂", "gâ-teau", 2], ["cadeau", "🎁", "ca-deau", 2],
  ["manteau", "🧥", "man-teau", 2], ["couteau", "🔪", "cou-teau", 2], ["marteau", "🔨", "mar-teau", 2], ["chapeau", "🎩", "cha-peau", 2],
  ["drapeau", "🚩", "dra-peau", 2], ["taureau", "🐂", "tau-reau", 2], ["chameau", "🐫", "cha-meau", 2], ["tortue", "🐢", "tor-tue", 2],
  ["maison", "🏠", "mai-son", 2, "s-z"], ["balai", "🧹", "ba-lai", 2], ["citron", "🍋", "ci-tron", 2], ["dragon", "🐉", "dra-gon", 2],
  ["camion", "🚚", "ca-mion", 2], ["avion", "✈️", "a-vion", 2], ["bonbon", "🍬", "bon-bon", 2],
  ["volcan", "🌋", "vol-can", 2], ["serpent", "🐍", "ser-pent", 2], ["cactus", "🌵", "cac-tus", 2], ["fourmi", "🐜", "four-mi", 2],
  ["violon", "🎻", "vio-lon", 2], ["panier", "🧺", "pa-nier", 2], ["ananas", "🍍", "a-na-nas", 2], ["domino", "🎲", "do-mi-no", 2, "sans-image"],
  ["koala", "🐨", "ko-a-la", 2], ["kimono", "👘", "ki-mo-no", 2], ["avocat", "🥑", "a-vo-cat", 2], ["chocolat", "🍫", "cho-co-lat", 2],
  ["caméra", "🎥", "ca-mé-ra", 2], ["papillon", "🦋", "pa-pil-lon", 2],
  // Palier 3 : oi, in, ui, gn, ill, mots longs
  ["oiseau", "🐦", "oi-seau", 3, "s-z"], ["poisson", "🐟", "pois-son", 3], ["croissant", "🥐", "crois-sant", 3], ["raisin", "🍇", "rai-sin", 3, "s-z"],
  ["dauphin", "🐬", "dau-phin", 3], ["requin", "🦈", "re-quin", 3], ["pingouin", "🐧", "pin-gouin", 3], ["jardin", "🏡", "jar-din", 3, "sans-image"],
  ["soleil", "☀️", "so-leil", 3], ["réveil", "⏰", "ré-veil", 3], ["tambour", "🥁", "tam-bour", 3], ["pompier", "🧑‍🚒", "pom-pier", 3],
  ["tableau", "🖼️", "ta-bleau", 3], ["éléphant", "🐘", "é-lé-phant", 3], ["kangourou", "🦘", "kan-gou-rou", 3], ["pantalon", "👖", "pan-ta-lon", 3],
  ["champignon", "🍄", "cham-pi-gnon", 3], ["escargot", "🐌", "es-car-got", 3], ["écureuil", "🐿️", "é-cu-reuil", 3, "s-z"], ["hérisson", "🦔", "hé-ris-son", 3],
  ["perroquet", "🦜", "per-ro-quet", 3], ["télévision", "📺", "té-lé-vi-sion", 3, "s-z"], ["ordinateur", "💻", "or-di-na-teur", 3],
  ["alligator", "🐊", "al-li-ga-tor", 3], ["rhinocéros", "🦏", "rhi-no-cé-ros", 3], ["parasol", "⛱️", "pa-ra-sol", 3],
].map(([word, symbol, cut, level, flag]) => ({ word, symbol, parts: cut.split("-"), level, image: flag !== "sans-image", simple: flag !== "s-z" }));
const wordBy = new Map(WORDS.map((w) => [w.word, w]));
const pictured = WORDS.filter((w) => w.image);
// Une syllabe parlée : clip dédié, reconnu par ce préfixe dans voix.js.
export const syl = (s) => `syl:${s}`;
const spell = (w) => (w.simple ? [...w.parts.map(syl), w.word] : [w.word]);
const parts = (w) => w.parts.join(" · ");

// Même son écrit autrement : jamais proposés ensemble, la question serait injuste.
const soundOf = (s) =>
  // « bal-lon » se dit « ba-lon » : la consonne doublée ne s'entend pas.
  plain(s).replace(/^(ba|pi|pe|a)[lr]$/, "$1").replace(/^h/, "").replace(/eau|au|o[ts]$/g, "o").replace(/^c(?=[aou])|^qu|^k/, "k").replace(/^c(?=[ei])/, "s")
    .replace(/ph/g, "f").replace(/ll|l-l/g, "l").replace(/(a|e|i|u)[ts]$/, "$1").replace(/ai$|ait$|ais$/, "e").replace(/em|en|am|an/g, "an").replace(/im|in|ain/g, "in").replace(/om|on/g, "on");
const pool = [...new Set(WORDS.filter((w) => w.simple).flatMap((w) => w.parts))];
function near(target, count, seed, level, avoid = []) {
  const banned = new Set([target, ...avoid].map(soundOf));
  const levelOf = (s) => Math.min(...WORDS.filter((w) => w.simple && w.parts.includes(s)).map((w) => w.level));
  // Les plus ressemblantes d'abord : même première lettre ou même fin. C'est là qu'il faut bien lire.
  const score = (s) => (s[0] === target[0] ? 2 : 0) + (s.slice(-2) === target.slice(-2) ? 2 : s.at(-1) === target.at(-1) ? 1 : 0) - Math.abs(s.length - target.length) * 0.5;
  const out = [];
  for (const s of mixed(pool.filter((p) => levelOf(p) <= level && p.length > 1), seed).sort((a, b) => score(b) - score(a))) {
    if (banned.has(soundOf(s))) continue;
    banned.add(soundOf(s));
    out.push(s);
    if (out.length === count) break;
  }
  return out;
}
const sylOption = (s) => option(s, { say: syl(s) });
const pictureOption = (w) => ({ value: w.word, label: w.word, symbol: w.symbol, say: w.word, hideLabel: true });

for (const w of WORDS.filter((x) => x.simple)) {
  const { word, symbol, level } = w;
  const n = w.parts.length;
  const common = { symbol, say: word, feedback: `${parts(w)} → ${word}`, sayFeedback: spell(w) };
  const offline = `Écris « ${word} » sur une bande de papier, coupe-la entre les syllabes, mélange les morceaux, puis reconstruis le mot.`;
  // 1. Mur de briques : construire le mot, une brique par syllabe.
  make("briques", word, "lettres", "lecture", "Le mur de syllabes", "Écoute le mot. Construis-le avec les briques.", level,
    "Lecture : assembler des syllabes pour former un mot", {
      ...common, kind: "bricks", target: w.parts.join("-"), count: n,
      bricks: mixed([...w.parts, ...near(w.parts[0], level === 1 ? 1 : 2, `b${word}`, level, w.parts)], `mur${word}`),
      demo: "Dis le mot lentement, un morceau à la fois. Touche une brique pour l’entendre. Quel morceau entends-tu en premier ?",
      offline,
    });
  // 2. La brique manquante.
  const hole = hash(word) % n;
  make("manque", word, "lettres", "sons", "La brique perdue", "Écoute le mot. Quelle brique manque ?", level,
    "Lecture : retrouver une syllabe dans un mot", {
      ...common, kind: "match", target: w.parts[hole],
      pieces: w.parts.map((p, i) => (i === hole ? "?" : p)),
      choices: mixed([w.parts[hole], ...near(w.parts[hole], 2, `m${word}`, level, w.parts)], `mm${word}`).map(sylOption),
      demo: "Lis les briques déjà posées, puis écoute encore le mot. Quel morceau n’est pas encore sur le mur ?",
      offline,
    });
  // 3. La première ou la dernière syllabe, à l'oreille.
  const last = hash(`fin${word}`) % 2 === 1;
  const heard = last ? w.parts.at(-1) : w.parts[0];
  if (heard.length > 1)
    make("oreille", word, "lettres", "sons", last ? "La fin des mots" : "Le début des mots",
      last ? "Quelle syllabe entends-tu à la fin du mot ?" : "Quelle syllabe entends-tu au début du mot ?", level,
      `Lecture : repérer la ${last ? "dernière" : "première"} syllabe`, {
        ...common, kind: "match", target: heard,
        choices: mixed([heard, ...near(heard, 2, `o${word}`, level, w.parts)], `oo${word}`).map(sylOption),
        demo: last ? "Dis le mot en tapant dans tes mains. Garde dans ta tête le dernier morceau." : "Dis le mot en tapant dans tes mains. Arrête-toi après le premier morceau.",
        offline: `Avec un adulte, cherche un autre mot qui ${last ? "finit" : "commence"} par « ${heard} ».`,
      });
  // 4. Le tambour.
  if (word !== "tambour") make("tambour", word, "lettres", "sons", "Le tambour des syllabes", "Tape une fois sur le tambour pour chaque syllabe.", n >= 4 ? 3 : level,
    "Lecture : découper un mot en syllabes", {
      ...common, kind: "clap", target: String(n), feedback: `${parts(w)} : ${n} syllabes.`,
      demo: "Pose ta main sous ton menton et dis le mot lentement. Ton menton descend à chaque syllabe.",
      offline: "Avec un adulte, tape dans tes mains les syllabes de Taha, d’Enzo, d’Idriss et des prénoms de ta famille. Qui en a le plus ?",
    });
  // 5. Lire le mot, puis choisir l'image. Le mot n'est dit qu'après.
  if (w.image) {
    const others = mixed(pictured.filter((o) => o.word !== word && o.level <= Math.max(level, 1)), `l${word}`)
      .sort((a, b) => Number(b.word[0] === word[0]) - Number(a.word[0] === word[0])).slice(0, 2);
    make("lire", word, "lettres", "lecture", "Je lis et je trouve", "Lis ce mot. Quelle est la bonne image ?", level,
      "Lecture : lire un mot en s’appuyant sur ses syllabes", {
        kind: "match", target: word, written: w.parts,
        choices: mixed([w, ...others], `ll${word}`).map(pictureOption),
        demo: "Lis une couleur à la fois. Touche une syllabe pour l’entendre, puis colle les morceaux.",
        feedback: common.feedback, sayFeedback: common.sayFeedback, offline: `Dessine : ${word}. Écris le mot dessous, une couleur par syllabe.`,
      });
  }
  // 6. Même début : comparer des mots à l'oreille.
  const twins = pictured.filter((o) => o.simple && o.word !== word && o.parts[0] === w.parts[0]);
  if (w.image && twins.length && w.parts[0].length > 1) {
    const twin = twins[hash(word) % twins.length];
    const top = Math.max(level, twin.level);
    const others = mixed(pictured.filter((o) => o.level <= top && soundOf(o.parts[0]) !== soundOf(w.parts[0]) && o.word[0] !== word[0]), `j${word}`).slice(0, 2);
    make("jumeaux", word, "lettres", "sons", "Les mots jumeaux", "Écoute le mot. Quelle image commence par la même syllabe ?", top,
      "Lecture : comparer le début des mots", {
        kind: "match", symbol, say: word, target: twin.word,
        choices: mixed([twin, ...others], `jj${word}`).map(pictureOption),
        demo: "Touche chaque image pour entendre son nom. Compare le tout premier morceau.",
        feedback: `${word} et ${twin.word} commencent par « ${w.parts[0]} ».`, sayFeedback: [syl(w.parts[0]), word, twin.word],
        offline: `Cherche dans la maison un objet qui commence par « ${w.parts[0]} ».`,
      });
  }
}

/* ---------- Syllabes : entendre puis lire ---------- */
export const SYLLABLES = {
  1: [["ma", "na", "la"], ["mi", "ni", "li"], ["mo", "no", "lo"], ["pa", "ba", "da"], ["po", "bo", "do"], ["pi", "bi", "di"], ["ta", "da", "fa"],
    ["ra", "la", "sa"], ["ri", "si", "vi"], ["fu", "vu", "tu"], ["mou", "nou", "lou"], ["pou", "bou", "tou"], ["cha", "ja", "sa"], ["ché", "jé", "vé"]],
  2: [["ban", "dan", "pan"], ["man", "mon", "mou"], ["ton", "tan", "tou"], ["bon", "don", "pon"], ["chou", "chon", "chan"], ["rai", "lai", "mai"],
    ["tau", "tou", "tan"], ["bla", "bra", "ba"], ["pli", "pri", "pi"], ["fro", "flo", "fo"], ["tra", "tar", "ta"], ["cro", "cor", "co"], ["bri", "bli", "bi"]],
  3: [["toi", "moi", "roi"], ["poi", "pou", "pon"], ["pin", "pan", "pon"], ["loin", "lin", "loi"], ["lui", "nui", "li"], ["gna", "na", "ga"],
    ["tri", "tir", "ti"], ["vin", "fin", "van"], ["droi", "roi", "doi"], ["cou", "gou", "trou"], ["bran", "ban", "bra"], ["fleu", "feu", "peu"]],
};
// Une syllabe seule s'entend mal : on la redit dans un mot connu (jamais écrit à l'écran).
const ANCHORS = Object.fromEntries(
  `ma maman,na ananas,la lapin,mi ami,ni niche,li livre,mo moto,no domino,lo vélo,pa papa,ba bateau,da panda,po poney,bo robot,do judo,
  pi pirate,bi bison,di lundi,ta tapis,fa famille,ra radio,sa savon,ri rideau,si sirop,vi vitre,fu fumée,vu revue,tu tulipe,mou mouton,nou nounours,
  lou loup,pou poupée,bou hibou,tou toupie,cha chameau,ja jamais,ché marché,jé géant,vé vélo,ban banc,dan danse,pan panda,man manteau,mon montagne,
  ton mouton,tan tante,bon bonbon,don dindon,pon pont,chou chouette,chon cochon,chan chanson,rai raisin,lai balai,mai maison,tau taureau,bla blague,
  bra bras,pli pli,pri prison,fro fromage,flo flocon,fo photo,tra travail,tar guitare,cro crocodile,cor corbeau,co cochon,bri abri,bli oubli,toi étoile,
  moi moineau,roi roi,poi poisson,pin sapin,loin loin,lin moulin,loi loisir,lui pluie,nui nuit,gna poignard,ga gâteau,tri tricot,tir tirelire,ti petit,
  vin vingt,fin dauphin,van vanille,droi droite,doi doigt,cou couteau,gou goûter,trou trousse,bran branche,fleu fleuve,feu feu,peu peureux`
    .split(",").map((x) => x.trim().split(" ")),
);
for (const [level, groups] of Object.entries(SYLLABLES))
  for (const group of groups)
    for (const target of group)
      make("ecoute", `${group.join("")}-${target}`, "lettres", "sons", "La brique qui parle", "Écoute la syllabe. Touche la bonne brique.", Number(level),
        "Lecture : associer une syllabe entendue et son écriture", {
          kind: "match", speaker: true, say: syl(target), sayMore: `Comme dans ${ANCHORS[target]}.`, target, brickChoices: true,
          // Ici les choix ne parlent pas : les entendre donnerait la réponse.
          choices: mixed(group, target + level).map((s) => option(s)),
          demo: "Écoute encore. Regarde la première lettre de chaque brique, puis la suite.",
          feedback: `C’est « ${target} ».`, sayFeedback: [syl(target)],
          offline: `Écris ${group.join(", ")} sur trois papiers. Un adulte dit une syllabe, tu attrapes le bon papier.`,
        });

/* ---------- Le son caché : quelle image contient ce son ? ---------- */
export const HEARD_SOUNDS = {
  ou: ["ou", 1, ["hibou", "souris", "mouton", "fourmi", "kangourou"]],
  on: ["on", 1, ["ballon", "cochon", "savon", "citron", "dragon", "papillon"]],
  ch: ["ch", 1, ["cochon", "château", "chapeau", "chocolat"]],
  an: ["an", 2, ["panda", "manteau", "volcan", "éléphant", "pantalon", "serpent"]],
  o: ["o", 2, ["moto", "bateau", "robot", "gâteau", "chameau", "domino"]],
  in: ["in", 3, ["lapin", "sapin", "raisin", "dauphin", "requin", "pingouin"]],
  oi: ["oi", 3, ["oiseau", "poisson", "croissant"]],
};
const hasSound = {
  ou: /ou/, on: /on(?![aeiouy])|om(?=[bp])|ion/, ch: /ch/, an: /an(?![aeiouyn])|am(?=[bp])|en(?=t)/,
  o: /o(?![iun])|au/, in: /in(?![aeiouy])|im(?=[bp])|ain/, oi: /oi|oy/,
};
for (const [sound, [label, level, words]] of Object.entries(HEARD_SOUNDS))
  for (const word of words) {
    const w = wordBy.get(word);
    const others = mixed(pictured.filter((o) => !hasSound[sound].test(o.word) && o.level <= Math.max(level, 2)), `s${sound}${word}`).slice(0, 2);
    make("son", `${sound}-${word}`, "lettres", "sons", "Le son caché", `Dans quelle image entends-tu le son « ${label} » ?`, Math.max(level, w.level),
      `Lecture : entendre le son « ${label} »`, {
        kind: "match", display: label, target: word, ...(sound === "ch" ? { sayPrompt: "Dans quelle image entends-tu le son che, comme dans cheval ?" } : {}),
        choices: mixed([w, ...others], `ss${sound}${word}`).map(pictureOption),
        demo: "Touche chaque image et écoute bien son nom. Le son peut se cacher au début, au milieu ou à la fin.",
        feedback: `On entend « ${label} » dans ${parts(w)}.`, sayFeedback: spell(w),
        offline: `Avec un adulte, trouve trois mots où l’on entend « ${label} ».`,
      });
  }

/* ---------- Lire une phrase ---------- */
// [palier, phrase (syllabes séparées par ·), question, bonne réponse, autres]
const sentences = [
  [1, "Ta·ha a un vé·lo.", "Qu’est-ce que Taha a ?", "vélo", "moto", "ballon"],
  [1, "En·zo a vu un la·pin.", "Qu’est-ce qu’Enzo a vu ?", "lapin", "canard", "souris"],
  [1, "I·driss a un ro·bot.", "Qu’est-ce qu’Idriss a ?", "robot", "ballon", "vélo"],
  [1, "Le mou·ton a vu le hi·bou.", "Qui le mouton a-t-il vu ?", "hibou", "renard", "cheval"],
  [1, "En·zo a sa·li le ta·pis a·vec sa mo·to.", "Avec quoi Enzo a-t-il sali le tapis ?", "moto", "ballon", "savon"],
  [1, "Ta·ha la·ve le co·chon.", "Quel animal Taha lave-t-il ?", "cochon", "cheval", "mouton"],
  [1, "I·driss va à l’é·co·le en mé·tro.", "Comment Idriss va-t-il à l’école ?", "métro", "vélo", "fusée"],
  [1, "Le pan·da a un ki·wi.", "Qu’est-ce que le panda a ?", "kiwi", "melon", "ballon"],
  [2, "En·zo a un beau cha·peau.", "Qu’est-ce qu’Enzo a ?", "chapeau", "manteau", "gâteau"],
  [2, "I·driss man·ge un bon gâ·teau.", "Que mange Idriss ?", "gâteau", "bonbon", "citron"],
  [2, "Ta·ha don·ne un ca·deau à son co·pain.", "Que donne Taha ?", "cadeau", "drapeau", "bonbon"],
  [2, "Le dra·gon dort dans le châ·teau.", "Où dort le dragon ?", "château", "bateau", "volcan"],
  [2, "La tor·tue mar·che sous un cac·tus.", "Qui marche sous le cactus ?", "tortue", "fourmi", "chameau"],
  [2, "En·zo re·gar·de un a·vion dans le ciel.", "Que regarde Enzo ?", "avion", "papillon", "ballon"],
  [2, "I·driss jou·e du vio·lon pour Ta·ha.", "De quoi joue Idriss ?", "violon", "radio", "ballon"],
  [2, "Le ser·pent se ca·che dans le pa·nier.", "Où se cache le serpent ?", "panier", "maison", "camion"],
  [2, "Ta·ha met son man·teau, car il fait froid.", "Que met Taha ?", "manteau", "chapeau", "kimono"],
  [2, "Le ca·mion por·te un gros ta·bleau.", "Qui porte le tableau ?", "camion", "bateau", "chameau"],
  [3, "L’oi·seau se po·se sur le toit de la mai·son.", "Où se pose l’oiseau ?", "maison", "bateau", "château"],
  [3, "En·zo voit un é·cu·reuil dans le jar·din.", "Quel animal voit Enzo ?", "écureuil", "hérisson", "escargot"],
  [3, "I·driss man·ge un crois·sant, et Ta·ha man·ge du rai·sin.", "Que mange Idriss ?", "croissant", "raisin", "chocolat"],
  [3, "Le dau·phin na·ge plus vi·te que le pin·gouin.", "Qui nage le plus vite ?", "dauphin", "pingouin", "requin"],
  [3, "Le ré·veil son·ne et En·zo se lè·ve.", "Qu’est-ce qui sonne ?", "réveil", "tambour", "télévision"],
  [3, "Quand il pleut, l’es·car·got sort se pro·me·ner.", "Qui sort quand il pleut ?", "escargot", "hérisson", "papillon"],
  [3, "Le pom·pier é·teint le feu près du vol·can.", "Qui éteint le feu ?", "pompier", "robot", "dragon"],
  [3, "Le per·ro·quet ré·pè·te tout ce que dit I·driss.", "Qui répète tout ?", "perroquet", "oiseau", "éléphant"],
  [3, "L’é·lé·phant a pris le pan·ta·lon de Ta·ha !", "Qu’est-ce que l’éléphant a pris ?", "pantalon", "chapeau", "manteau"],
  [3, "Les trois co·pains cons·trui·sent un ro·bot en bri·ques.", "Que construisent les copains ?", "robot", "château", "fusée"],
];
for (const [level, sentence, question, target, b, c] of sentences) {
  const text = sentence.replaceAll("·", "");
  make("phrase", text, "lettres", "lecture", "La petite phrase", question, level, "Lecture : comprendre une phrase", {
    kind: "match", sentence, target,
    choices: mixed([target, b, c], text).map((x) => pictureOption(wordBy.get(x))),
    demo: "Lis la phrase, un mot après l’autre. Si c’est difficile, touche la phrase pour l’écouter en suivant avec ton doigt.",
    saySentence: text, feedback: text, sayFeedback: [text],
    offline: "Relis la phrase à voix haute à un adulte, puis invente la suite de l’histoire.",
  });
}

/* ---------- Maths : des histoires vraiment différentes ---------- */
// La question demande tantôt le total, le reste, l'écart, ce qui manque ou un partage.
const spoken = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt"];
const pairs = {
  plus: { 1: [[3, 2], [4, 3], [5, 4], [6, 2], [2, 7]], 2: [[7, 5], [8, 6], [9, 4], [6, 6], [10, 5]], 3: [[12, 6], [9, 8], [14, 5], [11, 7], [13, 7]] },
  moins: { 1: [[5, 2], [7, 3], [8, 4], [9, 6], [10, 3]], 2: [[12, 4], [13, 5], [11, 6], [15, 5], [14, 7], [10, 6], [12, 2], [11, 1], [9, 5], [13, 3]], 3: [[18, 9], [20, 6], [17, 8], [16, 7], [19, 4], [18, 3], [16, 5], [15, 4], [20, 2], [12, 3]] },
};
const stories = [
  ["plus", "tour", "🧱", (a, b) => `Enzo empile ${a} briques. Idriss en ajoute ${b}. Combien de briques a la tour ?`],
  ["plus", "billes", "🔵", (a, b) => `Idriss a ${a} billes. Il en gagne ${b} à la récréation. Combien en a-t-il maintenant ?`],
  ["plus", "avant", "🍪", (a, b) => `Taha mange ${b} biscuits. Il en reste ${a} dans la boîte. Combien y en avait-il au début ?`],
  ["plus", "autobus", "🚌", (a, b) => `Il y a ${a} enfants dans le bus. À l’arrêt, ${b} enfants montent. Combien sont-ils ?`],
  ["moins", "ecart", "🏎️", (a, b) => `Taha a ${a} petites voitures. Enzo en a ${b}. Combien Taha en a-t-il de plus ?`],
  ["moins", "ballons", "🎈", (a, b) => `Idriss tient ${a} ballons. Le vent en emporte ${b}. Combien en reste-t-il ?`],
  ["moins", "manque", "🧱", (a, b) => `Pour finir sa fusée, Enzo veut ${a} briques. Il en a déjà ${b}. Combien lui en manque-t-il ?`],
  ["moins", "cachette", "🙈", (a, b) => `${a} enfants jouent à cache-cache. Taha en a trouvé ${b}. Combien sont encore cachés ?`],
];
for (const [operation, id, symbol, tell] of stories)
  for (const level of [1, 2, 3])
    for (const [a, b] of pairs[operation][level]) {
      const result = operation === "plus" ? a + b : a - b;
      make("histoire", `${id}-${a}-${b}`, "compter", "problemes", "Le défi des copains", tell(a, b), level,
        operation === "plus" ? "Problèmes : chercher un tout" : "Problèmes : chercher un reste ou un écart", {
          kind: "number", target: String(result), symbol, operation, sayPrompt: tell(spoken[a], spoken[b]).replace(/^./, (c) => c.toUpperCase()),
          counters: { a, b, operation, scene: id },
          demo: "Raconte l’histoire avec tes mots. Est-ce qu’on en a plus à la fin, ou moins ? Touche les dessins pour compter.",
          feedback: `${a} ${operation === "plus" ? "+" : "−"} ${b} = ${result}`,
          offline: `Rejoue l’histoire avec ${Math.max(a, result)} vraies briques.`,
        });
    }
for (const [each, friends, level] of [[1, 3, 1], [2, 2, 1], [3, 2, 1], [2, 3, 1], [4, 2, 2], [3, 3, 2], [5, 2, 2], [4, 3, 3], [6, 2, 3], [5, 3, 3]])
  make("partage", `${each}-${friends}`, "compter", "problemes", "Le partage", friends === 3
    ? `Taha, Enzo et Idriss se partagent ${each * friends} briques. Chacun en a autant. Combien en a chacun ?`
    : `Enzo et Idriss se partagent ${each * friends} briques. Chacun en a autant. Combien en a chacun ?`, level,
    "Problèmes : partager en parts égales", {
      kind: "number", target: String(each), symbol: "🧱", operation: "partage",
      counters: { a: each * friends, b: friends, operation: "partage", scene: "partage" },
      sayPrompt: `${friends === 3 ? "Taha, Enzo et Idriss" : "Enzo et Idriss"} se partagent ${spoken[each * friends]} briques. Chacun en a autant. Combien en a chacun ?`,
      demo: "Touche les briques une par une : elles vont chez chaque copain, à tour de rôle.",
      feedback: `${each * friends} briques pour ${friends} copains : ${each} chacun.`,
      offline: "Partage des briques ou des bouchons entre toi et ta famille. En reste-t-il ?",
    });
const near3 = (n, steps, seed) => {
  const others = [...new Set(mixed(steps, seed).map((d) => n + d))].filter((v) => v >= 0 && v !== n).slice(0, 2);
  return mixed([n, ...others], `n${seed}`).map((v) => option(v));
};
// Suites de 1 en 1, de 2 en 2, de 5 en 5, de 10 en 10, à l'endroit et à l'envers.
for (const [start, step, level] of [[3, 1, 1], [6, 1, 1], [2, 2, 1], [1, 2, 1], [9, -1, 1], [10, -2, 1], [18, 1, 2], [27, 1, 2], [12, 2, 2], [5, 5, 2], [10, 10, 2], [20, -1, 2], [30, -2, 2],
  [58, 1, 3], [68, 1, 3], [78, 1, 3], [35, 5, 3], [24, 10, 3], [90, -10, 3], [81, -1, 3], [46, 2, 3], [31, 1, 3], [44, 1, 3], [20, 10, 3], [15, 5, 3], [14, 2, 3], [57, 1, 3]]) {
  const seq = [0, 1, 2, 3].map((i) => start + i * step);
  const hole = 1 + (hash(`${start}/${step}`) % 3);
  make("suite", `${start}-${step < 0 ? "moins" : "plus"}-${Math.abs(step)}`, "compter", "nombres", "Le train de briques", "Quel nombre manque dans le train ?", level,
    "Nombres : continuer une suite", {
      kind: "match", train: seq.map((n, i) => (i === hole ? "?" : n)), target: String(seq[hole]),
      choices: near3(seq[hole], [1, -1, 2, -2, 10, -10].filter((d) => Math.abs(d) !== 10 || level > 1), `t${start}/${step}`),
      demo: "Regarde deux wagons qui se suivent. Est-ce que ça monte ou est-ce que ça descend ? De combien ?",
      feedback: seq.join(", "),
      offline: "Compte les marches d’un escalier en montant, puis à l’envers en descendant.",
    });
}
// La monnaie.
for (const [coins, level] of [[[2, 1], 1], [[2, 2], 1], [[1, 1, 1], 1], [[5, 1], 1], [[5, 2], 1], [[5, 2, 1], 2], [[5, 5], 2], [[10, 2], 2], [[10, 5], 2], [[2, 2, 2], 2],
  [[10, 5, 2], 3], [[10, 10], 3], [[20, 5], 3], [[20, 10, 2], 3], [[5, 5, 2, 1], 3]]) {
  const total = coins.reduce((a, b) => a + b, 0);
  make("monnaie", coins.join("-"), "compter", "calcul", "Le marchand de jouets", "Combien d’euros y a-t-il en tout ?", level, "Mesures : utiliser la monnaie", {
    kind: "number", coins, target: String(total),
    demo: "Commence par la plus grande valeur, puis ajoute les autres une par une.",
    feedback: `${coins.join(" + ")} = ${total} euros`,
    offline: "Joue à la marchande avec de vraies pièces et un adulte.",
  });
}
// L'heure : heures entières, puis demies.
for (const [h, half, level] of [[3, 0, 1], [7, 0, 1], [9, 0, 1], [12, 0, 1], [5, 0, 1], [1, 0, 2], [11, 0, 2], [8, 0, 2], [2, 30, 3], [4, 30, 3], [10, 30, 3], [8, 30, 3], [6, 0, 2], [10, 0, 2], [4, 0, 1], [2, 0, 1]]) {
  const label = (x, m = half) => `${((x + 11) % 12) + 1} h${m ? " 30" : ""}`;
  make("heure", `${h}-${half}`, "compter", "nombres", "La grande horloge", "Quelle heure est-il ?", level, "Mesures : lire l’heure", {
    kind: "match", clock: [h, half], target: label(h),
    choices: mixed([label(h), label(h + 2), half ? label(h, 0) : label(h + 5)], `h${h}${half}`).map((v) => option(v)),
    demo: half ? "La grande aiguille est en bas, sur le six : c’est la demie. La petite aiguille a dépassé l’heure." : "La petite aiguille montre l’heure. La grande est tout en haut, sur le douze.",
    feedback: `Il est ${label(h)}.`,
    offline: "Regarde une horloge avec un adulte au repas, puis au coucher.",
  });
}
// Combien de briques ? Reconnaître dizaines et unités sans donner le nombre.
for (const [n, level] of [[6, 1], [8, 1], [10, 1], [11, 1], [13, 2], [16, 2], [19, 2], [22, 2], [25, 2], [31, 2], [34, 3], [42, 3], [45, 3], [53, 3], [67, 3], [71, 3], [76, 3], [84, 3], [90, 3], [95, 3], [28, 3], [37, 3], [40, 3], [51, 3], [59, 3], [64, 3]])
  make("combien", n, "compter", "nombres", "Les barres de dix briques", "Combien de briques vois-tu ?", level, "Nombres : dizaines et unités", {
    kind: "match", bars: n, target: String(n),
    choices: near3(n, n > 10 && n % 10 && n % 11 ? [(n % 10) * 10 + Math.floor(n / 10) - n, 10, -1, 1] : [1, -1, 2], `c${n}`),
    demo: "Une barre, c’est dix briques. Compte d’abord les barres : dix, vingt, trente. Puis ajoute les briques seules.",
    feedback: `${Math.floor(n / 10)} dizaine${n >= 20 ? "s" : ""} et ${n % 10} unité${n % 10 > 1 ? "s" : ""} : ${n}`,
    offline: "Fais des tours de dix briques. Combien en as-tu en tout ?",
  });
// Ranger du plus petit au plus grand.
for (const [list, level] of [[[5, 2, 8], 1], [[9, 3, 6], 1], [[1, 10, 7], 1], [[4, 9, 0], 1], [[12, 21, 15], 2], [[30, 13, 19], 2], [[27, 17, 37], 2], [[20, 12, 22], 2], [[45, 54, 50], 3], [[67, 76, 70], 3], [[91, 19, 90], 3], [[83, 38, 80], 3], [[69, 96, 79], 3], [[24, 42, 30], 3], [[51, 15, 35], 3], [[40, 60, 20], 3], [[33, 39, 36], 3]])
  make("ranger", list.join("-"), "compter", "nombres", "L’escalier des nombres", "Range les briques du plus petit nombre au plus grand.", level, "Nombres : comparer et ranger", {
    kind: "bricks", count: 3, bricks: list.map(String), target: [...list].sort((a, b) => a - b).join("-"),
    demo: "Cherche d’abord le plus petit. Avec deux chiffres, regarde les dizaines en premier.",
    feedback: [...list].sort((a, b) => a - b).join(" < "),
    offline: "Écris trois nombres sur des papiers et range-les sur la table.",
  });
// Calcul rapide.
for (const [a, op, b, level] of [[4, "+", 4, 1], [3, "+", 7, 1], [6, "+", 3, 1], [8, "−", 3, 1], [10, "−", 4, 1], [5, "+", 5, 1], [9, "−", 9, 1], [6, "+", 0, 1], [7, "+", 7, 2], [9, "+", 5, 2], [12, "−", 2, 2], [10, "+", 8, 2], [15, "−", 6, 2], [8, "+", 7, 2],
  [20, "+", 30, 3], [9, "+", 9, 3], [35, "+", 4, 3], [40, "−", 10, 3], [28, "−", 5, 3], [16, "+", 10, 3], [50, "+", 7, 3], [10, "+", 3, 2], [2, "+", 8, 2], [11, "−", 1, 2], [6, "+", 6, 2], [9, "+", 1, 2], [20, "+", 5, 3], [10, "+", 10, 3], [12, "+", 3, 3], [18, "−", 2, 3], [15, "+", 1, 3]]) {
  const r = op === "+" ? a + b : a - b;
  make("calcul", `${a}-${op === "+" ? "plus" : "moins"}-${b}`, "compter", "calcul", "Le calcul éclair", "Calcule dans ta tête.", level, "Calcul mental", {
    kind: "number", display: `${a} ${op} ${b} = ?`, target: String(r),
    ...(a <= 20 && b <= 20 ? { counters: { a, b, operation: op === "+" ? "plus" : "moins", scene: "calcul" } } : {}),
    demo: op === "+" ? "Pars du plus grand nombre, puis avance." : "Pars du premier nombre, puis recule.",
    feedback: `${a} ${op} ${b} = ${r}`,
    offline: "Demande un calcul à un adulte, puis invente-lui-en un !",
  });
}

// Manipuler : poser des billes, puis construire un nombre avec des barres de dix.
const tensWords = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
const numberWord = (n) => (n <= 20 ? spoken[n] : `${tensWords[Math.floor(n / 10)]}${n % 10 ? (n % 10 === 1 ? " et un" : ` ${spoken[n % 10]}`) : ""}`);
for (const [n, level] of [[3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1]])
  make("poser", n, "compter", "nombres", "Le plateau de billes", `Pose ${n} billes sur le plateau.`, level, "Nombres : construire une quantité", {
    kind: "beads", target: String(n), sayPrompt: `Pose ${spoken[n]} billes sur le plateau.`,
    demo: "Touche une place pour poser une bille. Compte à voix haute à chaque fois.",
    feedback: `Il y a ${n} billes.`, offline: `Pose ${n} bouchons sur la table, puis fais deux petits groupes.`,
  });
for (const [n, level] of [[11, 2], [12, 2], [14, 2], [17, 2], [18, 2], [20, 2], [23, 2], [26, 2], [30, 2], [35, 2], [21, 3], [29, 3], [32, 3], [38, 3], [41, 3], [46, 3], [50, 3], [54, 3], [60, 3], [63, 3]])
  make("poser", n, "compter", "nombres", "Les paquets de dix", `Construis le nombre ${n}.`, level, "Nombres : dizaines et unités", {
    kind: "tens", target: String(n), sayPrompt: `Construis le nombre ${numberWord(n)}, avec des barres de dix et des briques.`,
    demo: "Une barre, c’est dix briques. Pose d’abord les barres, puis ajoute les briques seules.",
    feedback: `${n}, c’est ${Math.floor(n / 10)} dizaine${n >= 20 ? "s" : ""} et ${n % 10} unité${n % 10 > 1 ? "s" : ""}.`,
    offline: `Fais des paquets de dix crayons, puis montre ${n}.`,
  });

// Trop difficile au milieu du CP : ces questions restent lisibles dans le carnet,
// mais ne sont plus proposées.
const tooHard = ({ id, hands: h }) => {
  const [, kind, rest] = id.match(/^base-v7-([a-z]+)-(.*)$/);
  const n = (rest.match(/\d+/g) || []).map(Number);
  if (kind === "histoire") {
    if (rest.startsWith("avant")) return true; // chercher l'état de départ
    if (/^(ecart|manque)/.test(rest)) return n[0] > 10 || h.palier === 1; // comparer, compléter
    return h.operation === "moins" && n[1] > n[0] % 10 && n[0] > 12; // retraits qui passent la dizaine
  }
  if (kind === "partage") return n[0] * n[1] > 10;
  if (kind === "suite") return n[0] >= 60 || (rest.includes("moins") && !rest.endsWith("-1")) || ["24-plus-10", "46-plus-2"].includes(rest);
  if (kind === "monnaie") return h.coins.length > 2 && Number(h.target) > 8;
  if (kind === "heure") return n[1] > 0;
  if (kind === "combien") return n[0] >= 70;
  if (kind === "ranger") return Math.max(...n) >= 70;
  if (kind === "calcul") return ["9-plus-5", "15-moins-6", "8-plus-7", "35-plus-4", "40-moins-10", "28-moins-5"].includes(rest);
  return false;
};
export const RETIRED = new Set(adventureQuestions.filter((q) => q.hands.theme === "compter" && tooHard(q)).map((q) => q.id));

/* ---------- Questionner le monde ---------- */
// [id, catégorie, image, indice, question, [bonne réponse, icône], [autre], [autre], explication, activité]
const world = [
  ["parapluie", "temps", "🌧️", "Pense à ce qui te garde au sec.", "Il pleut. Que prend Idriss pour sortir ?", ["Un parapluie", "☂️"], ["Des lunettes de soleil", "🕶️"], ["Un maillot de bain", "🩳"], "Le parapluie protège de la pluie.", "Note le temps qu’il fait chaque jour de la semaine avec un dessin."],
  ["printemps", "temps", "🌸", "C’est après l’hiver.", "En quelle saison les fleurs commencent-elles à pousser ?", ["Au printemps", "🌷"], ["En hiver", "⛄"], ["En automne", "🍂"], "Au printemps, il fait plus doux et les plantes poussent.", "Cherche des bourgeons ou des fleurs pendant une promenade."],
  ["mois", "temps", "📅", "Compte sur les bosses et les creux de tes poings avec un adulte.", "Combien y a-t-il de mois dans une année ?", ["Douze", "📅"], ["Sept", "🗓️"], ["Quatre", "🍀"], "Une année compte douze mois, de janvier à décembre.", "Trouve le mois de ton anniversaire sur un calendrier."],
  ["samedi", "temps", "🗓️", "Récite les jours dans l’ordre.", "Quel jour vient juste après samedi ?", ["Dimanche", "😴"], ["Lundi", "🎒"], ["Vendredi", "🎉"], "Après samedi vient dimanche.", "Récite les jours de la semaine à l’envers !"],
  ["pousser", "temps", "👶", "Pense à toi quand tu étais petit.", "Qui est le plus jeune ?", ["Le bébé", "👶"], ["L’enfant", "🧒"], ["Le grand-père", "👴"], "On est d’abord bébé, puis enfant, puis adulte.", "Range des photos de toi de la plus ancienne à la plus récente."],
  ["terre", "espace", "🌍", "Elle est ronde comme une balle.", "Sur quelle planète habitons-nous ?", ["La Terre", "🌍"], ["La Lune", "🌙"], ["Le Soleil", "☀️"], "Nous vivons sur la Terre. La Lune tourne autour d’elle.", "Trouve la France sur un globe ou une carte."],
  ["mer", "espace", "🗺️", "Sur une carte, on choisit la couleur de l’eau.", "De quelle couleur dessine-t-on la mer sur une carte ?", ["En bleu", "🟦"], ["En rouge", "🟥"], ["En noir", "⬛"], "Sur les cartes, l’eau est dessinée en bleu.", "Dessine la carte d’une île au trésor."],
  ["feu", "espace", "🚦", "Pense au petit bonhomme.", "De quelle couleur est le bonhomme quand on peut traverser ?", ["Vert", "🟢"], ["Rouge", "🔴"], ["Bleu", "🔵"], "Au bonhomme vert, on regarde quand même des deux côtés avant de traverser.", "Traverse avec un adulte en disant tout haut ce que tu vérifies."],
  ["montagne", "espace", "🏔️", "On y va parfois faire du ski.", "Où trouve-t-on de la neige même quand il fait doux en bas ?", ["En haut d’une montagne", "🏔️"], ["Sur la plage", "🏖️"], ["Dans le désert", "🏜️"], "Plus on monte, plus il fait froid.", "Construis une montagne en briques avec un sommet blanc."],
  ["phare", "espace", "🚢", "Il brille la nuit au bord de la mer.", "Qu’est-ce qui guide les bateaux la nuit ?", ["Un phare", "💡"], ["Un arbre", "🌳"], ["Un nuage", "☁️"], "Le phare envoie une lumière que les marins voient de loin.", "Construis un phare en briques et éclaire-le avec une lampe."],
  ["genou", "corps", "🦵", "Plie ta jambe.", "Qu’est-ce qui te permet de plier la jambe ?", ["Le genou", "🦵"], ["Le coude", "💪"], ["Le cou", "🧣"], "Le genou est l’articulation de la jambe.", "Essaie de marcher sans plier les genoux !"],
  ["langue", "corps", "🍦", "Elle est dans ta bouche.", "Avec quoi sens-tu le goût de la glace ?", ["La langue", "👅"], ["Le nez", "👃"], ["La main", "✋"], "La langue reconnaît le sucré, le salé, l’acide et l’amer.", "Goûte trois aliments les yeux fermés et devine."],
  ["squelette", "corps", "🦴", "C’est dur et c’est à l’intérieur.", "Qu’est-ce qui tient ton corps droit ?", ["Les os", "🦴"], ["Les cheveux", "💇"], ["Les ongles", "💅"], "Tous les os ensemble forment le squelette.", "Touche tes os : poignet, coude, genou, cheville."],
  ["casque", "corps", "🚲", "Il protège la tête.", "Que met Enzo pour faire du vélo ?", ["Un casque", "⛑️"], ["Un chapeau", "🎩"], ["Une couronne", "👑"], "Le casque protège la tête en cas de chute.", "Vérifie avec un adulte que ton casque est bien réglé."],
  ["fruits", "corps", "🍽️", "Il pousse sur un arbre.", "Quel goûter vient d’un arbre ?", ["Une pomme", "🍎"], ["Une carotte", "🥕"], ["Un bonbon", "🍬"], "La pomme pousse sur le pommier. La carotte pousse dans la terre.", "Prépare une salade de fruits avec un adulte."],
  ["poumons", "corps", "🎈", "Pose la main sur ton ventre et souffle.", "Que fais-tu entrer dans ton corps quand tu respires ?", ["De l’air", "💨"], ["De l’eau", "💧"], ["Du sable", "🏖️"], "L’air entre dans les poumons, puis il ressort.", "Souffle sur une plume le plus longtemps possible."],
  ["abeille", "vivant", "🐝", "C’est sucré et on le met sur les tartines.", "Que fabriquent les abeilles ?", ["Du miel", "🍯"], ["Du lait", "🥛"], ["Du pain", "🍞"], "Les abeilles fabriquent le miel avec le nectar des fleurs.", "Observe les insectes sur une fleur, sans les toucher."],
  ["pingouin", "vivant", "🐧", "Regarde ce qu’il a de chaque côté du corps.", "Quel oiseau nage très bien mais ne vole pas ?", ["Le manchot", "🐧"], ["L’aigle", "🦅"], ["Le hibou", "🦉"], "Le manchot se sert de ses ailes pour nager.", "Marche comme un manchot jusqu’à la cuisine."],
  ["araignee", "vivant", "🕷️", "Compte les pattes sur une image, quatre de chaque côté.", "Combien de pattes a une araignée ?", ["Huit", "🕷️"], ["Six", "🐜"], ["Quatre", "🐈"], "L’araignée a huit pattes. Les insectes en ont six.", "Fabrique une araignée à huit pattes en pâte à modeler."],
  ["mammifere", "vivant", "🍼", "Il boit le lait de sa maman.", "Quel bébé boit le lait de sa maman ?", ["Le chaton", "🐱"], ["Le poussin", "🐥"], ["Le poisson", "🐟"], "Les mammifères boivent le lait de leur mère.", "Cherche d’autres animaux qui boivent du lait quand ils sont petits."],
  ["dino", "vivant", "🦕", "On ne peut les voir que dans les livres et les musées.", "Quels animaux ont disparu ?", ["Les dinosaures", "🦖"], ["Les éléphants", "🐘"], ["Les chevaux", "🐴"], "Les grands dinosaures ont disparu il y a très longtemps.", "Construis un dinosaure en briques et invente son nom."],
  ["escargot", "vivant", "🐌", "Il la porte sur son dos.", "Où se cache l’escargot quand il a peur ?", ["Dans sa coquille", "🐚"], ["Dans un nid", "🪺"], ["Dans l’eau", "🌊"], "La coquille protège l’escargot.", "Cherche des escargots après la pluie, puis laisse-les tranquilles."],
  ["carnivore", "vivant", "🦁", "Regarde ses grandes dents.", "Que mange le lion ?", ["De la viande", "🍖"], ["De l’herbe", "🌿"], ["Des graines", "🌾"], "Le lion est carnivore : il mange d’autres animaux.", "Range tes animaux jouets selon ce qu’ils mangent."],
  ["ours", "vivant", "🐻", "Il fait froid et il y a peu à manger.", "Que fait l’ours une grande partie de l’hiver ?", ["Il dort", "😴"], ["Il se baigne", "🏊"], ["Il pond des œufs", "🥚"], "L’ours se repose dans sa tanière en hiver.", "Fabrique une tanière avec des coussins."],
  ["laine", "matiere", "🧶", "L’animal est frisé et fait bêê.", "D’où vient la laine du pull ?", ["Du mouton", "🐑"], ["Du poisson", "🐟"], ["Du caillou", "🪨"], "On tond le mouton, puis on file la laine.", "Touche des tissus et cherche le plus doux."],
  ["bois", "matiere", "🪑", "Avant, elle avait des racines et des feuilles.", "Avec quoi est faite une table en bois ?", ["Un arbre", "🌳"], ["Du sable", "🏖️"], ["De la laine", "🧶"], "Le bois vient du tronc des arbres.", "Trouve cinq objets en bois chez toi."],
  ["verre", "matiere", "🪟", "On voit à travers.", "Quelle matière laisse voir à travers ?", ["Le verre", "🪟"], ["Le bois", "🪵"], ["Le métal", "🔩"], "Le verre est transparent.", "Regarde le jardin à travers différents objets : lesquels sont transparents ?"],
  ["sucre", "matiere", "🍵", "On ne le voit plus, mais le goût est là.", "Que fait le sucre dans l’eau tiède ?", ["Il se dissout", "🥄"], ["Il devient bleu", "🟦"], ["Il s’envole", "🕊️"], "Le sucre se mélange à l’eau et on ne le voit plus.", "Essaie avec un adulte : sucre, sel, sable. Lequel ne disparaît pas ?"],
  ["neige", "matiere", "⛄", "Pense à un glaçon dans ta main.", "Que devient le bonhomme de neige au soleil ?", ["De l’eau", "💧"], ["Du sable", "🏜️"], ["Du verre", "🪟"], "La neige est de l’eau gelée. Elle fond quand il fait chaud.", "Mets un glaçon au soleil et un à l’ombre. Lequel fond le premier ?"],
  ["air", "matiere", "🪁", "On ne le voit pas, mais il pousse.", "Qu’est-ce qui fait voler le cerf-volant d’Idriss ?", ["Le vent", "💨"], ["La pluie", "🌧️"], ["La nuit", "🌙"], "Le vent, c’est de l’air qui bouge.", "Fabrique un moulin à vent en papier."],
  ["levier", "objets", "🏗️", "Elle est très haute sur les chantiers.", "Quelle machine soulève des charges très lourdes ?", ["La grue", "🏗️"], ["Le vélo", "🚲"], ["La radio", "📻"], "La grue soulève et déplace des objets lourds.", "Construis une grue avec des briques et une ficelle."],
  ["pont", "objets", "🌉", "On passe dessus.", "Que construit-on pour traverser une rivière ?", ["Un pont", "🌉"], ["Une tour", "🗼"], ["Un mur", "🧱"], "Le pont relie les deux rives.", "Construis un pont en briques assez solide pour une petite voiture."],
  ["solide", "objets", "🧱", "Regarde comment sont posées les briques d’une maison.", "Enzo veut un mur solide. Comment pose-t-il ses briques ?", ["En les croisant", "🧱"], ["En piles séparées", "🗼"], ["En les lançant", "🤾"], "Quand les briques se chevauchent, elles se tiennent entre elles.", "Construis deux murs, un croisé et un en piles. Lequel résiste le mieux ?"],
  ["thermometre", "objets", "🌡️", "On le regarde quand on a de la fièvre.", "Quel objet mesure la chaleur ?", ["Le thermomètre", "🌡️"], ["La règle", "📏"], ["La montre", "⌚"], "Le thermomètre mesure la température.", "Mesure la température dehors le matin et l’après-midi."],
  ["pile", "objets", "🔦", "Elle se glisse à l’intérieur.", "Que faut-il mettre dans la lampe de poche ?", ["Une pile", "🔋"], ["De l’eau", "💧"], ["Du pain", "🍞"], "La pile donne l’électricité à la lampe.", "Avec un adulte, regarde où se cache la pile dans un jouet."],
  ["outil", "objets", "🔨", "Il tape fort.", "Quel outil enfonce un clou ?", ["Le marteau", "🔨"], ["Le pinceau", "🖌️"], ["Les ciseaux", "✂️"], "Le marteau tape sur la tête du clou.", "Nomme les outils de la maison avec un adulte."],
];
const worldGoals = {
  temps: "Se situer dans le temps", espace: "Se situer dans l’espace", corps: "Le corps humain",
  vivant: "Les animaux et les végétaux", matiere: "La matière", objets: "Les objets techniques",
};
for (const [id, category, symbol, hint, question, good, b, c, why, offline] of world)
  make("monde", id, "observer", "sciences", "Les curieux", question, 1, `Questionner le monde : ${worldGoals[category]}`, {
    kind: "match", category, symbol, target: good[0], demo: hint, feedback: why, sayFeedback: [why], offline,
    choices: mixed([good, b, c], id).map(([label, icon]) => ({ value: label, label, symbol: icon, say: label })),
  });

/* ---------- L'atelier des couleurs ---------- */
export const PAINTS = {
  rouge: "#e23b2e", jaune: "#ffd21f", bleu: "#1f6fd6", blanc: "#ffffff", noir: "#23252b",
  orange: "#f5881f", vert: "#3aa655", violet: "#7d4bb3", rose: "#f7a6bd", gris: "#8f939b",
  marron: "#84502b", "bleu clair": "#93c5f5", "vert clair": "#a5dba0", "bleu foncé": "#143a75",
  "jaune clair": "#fff0a3", "orange clair": "#fcc890", "violet clair": "#c3aade",
  "rouge foncé": "#8a1f1b", "vert foncé": "#1f5c35", "violet foncé": "#45286b", kaki: "#7d7228",
};
// On part toujours de ces cinq peintures ; les couleurs secondaires se fabriquent.
export const PRIMARY = ["rouge", "jaune", "bleu"];
export const BASE = [...PRIMARY, "blanc", "noir"];
export const SECONDARY = ["orange", "vert", "violet"];
export const MIXES = [
  ["rouge", "jaune", "orange", 1], ["bleu", "jaune", "vert", 1], ["rouge", "bleu", "violet", 1], ["rouge", "blanc", "rose", 1],
  ["noir", "blanc", "gris", 1], ["bleu", "blanc", "bleu clair", 2], ["vert", "blanc", "vert clair", 2], ["bleu", "noir", "bleu foncé", 2], ["orange", "bleu", "marron", 2],
];
export const some = (color) => (/^[aeiouyéh]/.test(color) ? `de l’${color}` : `du ${color}`);
// Mélanges du labo seulement : ils complètent la logique (blanc = plus clair, noir = plus foncé).
const LAB_MIXES = [
  ["jaune", "blanc", "jaune clair"], ["orange", "blanc", "orange clair"], ["violet", "blanc", "violet clair"],
  ["rouge", "noir", "rouge foncé"], ["vert", "noir", "vert foncé"], ["violet", "noir", "violet foncé"], ["jaune", "noir", "kaki"],
  ["orange", "noir", "marron"], ["vert", "rouge", "marron"], ["violet", "jaune", "marron"],
];
const mixKey = (a, b) => [a, b].sort().join("+");
const allMixes = [...MIXES, ...LAB_MIXES];
const mixTable = new Map(allMixes.map(([a, b, r]) => [mixKey(a, b), r]));
export const mixOf = (a, b) => (a === b ? a : mixTable.get(mixKey(a, b)));
// Un seul enregistrement par mélange, quel que soit l'ordre choisi par l'enfant.
export const mixSentence = (a, b) => {
  const [x, y, result] = allMixes.find(([p, q]) => mixKey(p, q) === mixKey(a, b));
  return `${x} et ${y}, cela donne ${result}.`;
};
/* Le labo : quatre découvertes, dans l'ordre. L'enfant trouve la règle en mélangeant ;
   elle n'est dite qu'après. « need » : combien de couleurs de « finds » trouver. */
const madeWith = (color, except) => [...new Set(allMixes.filter((m) => m.includes(color) && !except.includes(m[2])).map((m) => m[2]))];
export const LAB_STEPS = [
  { finds: SECONDARY, need: 3, goal: "Mélange le rouge, le jaune et le bleu, deux par deux. Trouve les trois couleurs cachées !",
    rule: "Avec les trois couleurs de base, tu as fabriqué l’orange, le vert et le violet !" },
  { finds: madeWith("blanc", ["gris"]), need: 3, goal: "Que fait le blanc ? Mélange-le avec trois couleurs différentes.",
    rule: "Tu as trouvé : le blanc rend les couleurs plus claires !" },
  { finds: madeWith("noir", ["gris"]), need: 3, goal: "Et le noir, que fait-il ? Mélange-le avec trois couleurs différentes.",
    rule: "Tu as trouvé : le noir rend les couleurs plus foncées !" },
  { finds: ["gris", "marron"], need: 2, goal: "Il reste deux couleurs mystère : le gris et le marron. Comment les fabriquer ?",
    rule: "Bravo ! Tu connais la logique des couleurs. Maintenant, mélange comme tu veux !" },
];
export const LAB_UNNAMED = "Cette couleur n’a pas de nom. Comment l’appellerais-tu ?";
export const labStep = (found) => LAB_STEPS.find((s) => s.finds.filter((c) => found.includes(c)).length < s.need);
/** Deux peintures disponibles qui donnent une couleur encore cachée de l'étape. */
export const labHint = (found) => {
  const pots = [...BASE, ...SECONDARY.filter((c) => found.includes(c))];
  const step = labStep(found);
  return step && allMixes.find(([a, b, r]) => step.finds.includes(r) && !found.includes(r) && pots.includes(a) && pots.includes(b));
};
export const recipeOf = (color) => allMixes.find((m) => m[2] === color)?.slice(0, 2);
export const labTexts = [
  ...LAB_STEPS.flatMap((s) => [s.goal, s.rule]), LAB_UNNAMED, ...BASE, ...SECONDARY,
  ...allMixes.flatMap(([a, b]) => [mixSentence(a, b)]),
];
const paint = (name) => ({ value: name, label: name, color: PAINTS[name], say: name });
const things = {
  orange: ["une carotte", "🥕"], vert: ["une grenouille", "🐸"], violet: ["du raisin", "🍇"], rose: ["un cochon", "🐷"], gris: ["un éléphant", "🐘"],
  "bleu clair": ["un glaçon", "🧊"], "vert clair": ["une salade", "🥬"], "bleu foncé": ["la nuit", "🌃"], marron: ["un ours", "🐻"],
};
const results = MIXES.map((m) => m[2]);
for (const [a, b, result, level] of MIXES) {
  const [thing, symbol] = things[result];
  const wrong = (seed, list = results) => mixed(list.filter((c) => c !== result && c !== a && c !== b && !c.startsWith(result) && !result.startsWith(c)), seed).slice(0, 2);
  const common = { mix: [a, b], result, feedback: `${a} + ${b} = ${result}`, sayFeedback: [mixSentence(a, b)] };
  const offline = `Avec un adulte, mélange un peu de peinture : ${a} et ${b}. Que se passe-t-il si tu mets plus de ${a} ?`;
  const goal = "Arts plastiques : mélanger les couleurs";
  make("disque", `${a}-${b}`, "couleurs", "arts", "Le disque magique", "Quelle couleur va apparaître quand le disque tourne ?", level, goal, {
    ...common, kind: "match", target: result, choices: mixed([result, ...wrong(`d${a}${b}`)], `dd${a}${b}`).map(paint),
    demo: "Imagine que tu mélanges ces deux peintures avec un pinceau. Choisis une couleur, puis le disque te montrera.", offline,
  });
  const partners = BASE.filter((c) => c !== a && c !== b);
  make("pot", `${a}-${b}`, "couleurs", "arts", "Le pot qui manque", `Idriss a déjà ${some(a)}. Que doit-il ajouter pour faire ${some(result)} ?`, level, goal, {
    ...common, kind: "match", ami: "Idriss", mix: [a, b], hideSecond: true, target: b,
    // Une autre couleur donnerait un autre résultat : une seule bonne réponse.
    choices: mixed([b, ...mixed(partners.filter((c) => mixOf(a, c) !== result), `p${a}${b}`).slice(0, 2)], `pp${a}${b}`).map(paint),
    demo: "Regarde la couleur à obtenir. Est-elle plus claire, plus foncée, ou toute différente ?", offline,
  });
  make("recette", result, "couleurs", "arts", "La recette de couleur", `Taha veut peindre ${thing}. Quelles deux couleurs mélange-t-il pour faire ${some(result)} ?`, level, goal, {
    ...common, kind: "paint", ami: "Taha", symbol, target: [a, b].sort().join("+"),
    // Toujours dans le même ordre : les couleurs de base d'abord. Une seule recette possible parmi elles.
    paints: [...new Set([...BASE, a, b])].filter((c) => c === a || c === b || ![a, b].some((d) => mixOf(c, d) === result)),
    demo: "Pose deux couleurs sur le disque et fais-le tourner. Si ce n’est pas la bonne, essaie un autre mélange !", offline,
  });
  make("nom", result, "couleurs", "lecture", "Je lis les couleurs", "Lis le mot. Quelle est cette couleur ?", level, "Lecture : lire les noms des couleurs", {
    kind: "match", display: result, target: result, colorsOnly: true,
    choices: mixed([result, ...wrong(`n${result}`)], `nn${result}`).map((c) => { const { say, ...o } = paint(c); return { ...o, hideLabel: true }; }),
    demo: "Lis le début du mot, puis la fin. Touche le bouton Écouter si tu as besoin d’aide.",
    feedback: `C’est écrit : ${result}.`, sayFeedback: [result],
    offline: `Trouve chez toi trois objets de couleur ${result}.`,
  });
  make("recherche", result, "couleurs", "arts", "La chasse aux couleurs", `Enzo cherche quelque chose de cette couleur. Que choisit-il ?`, level, "Arts plastiques : reconnaître les nuances", {
    ...common, kind: "match", ami: "Enzo", mixReveal: true, target: thing,
    choices: mixed([result, ...wrong(`c${result}`)], `cc${result}`).map((c) => ({ value: things[c][0], label: things[c][0], symbol: things[c][1], say: things[c][0] })),
    demo: "Fais tourner le disque pour voir la couleur, puis cherche l’image qui lui ressemble.", offline,
  });
}

// L'ordre logique : les mélanges des trois couleurs de base, puis blanc et noir, puis les mélanges de mélanges.
export const colorOf = ({ hands: h }) => (h.theme === "couleurs" ? h.result || h.target : null);
export const colorStage = (color) => {
  if (!color || SECONDARY.includes(color)) return 0;
  return recipeOf(color).some((c) => SECONDARY.includes(c)) ? 2 : 1;
};

/* ---------- Le parcours du jour ---------- */
export const THEMES = ["compter", "lettres", "observer", "couleurs"];
// Chaque ligne est une étape : les formats possibles, choisis à tour de rôle.
const STEPS = {
  compter: [["histoire"], ["poser", "combien", "ranger"], ["suite"], ["histoire-moins", "histoire-moins", "partage"], ["heure", "monnaie"], ["calcul"]],
  lettres: [["ecoute"], ["briques"], ["oreille", "jumeaux", "tambour"], ["manque", "son"], ["lire"], ["phrase", "phrase", "tracer"]],
  observer: [["monde"], ["monde"], ["monde"], ["monde"], ["monde"], ["monde"]],
  couleurs: [["disque"], ["recette"], ["pot"], ["nom"], ["recherche"], ["disque", "recette", "pot"]],
};
// Les découvertes et les tracés des versions précédentes restent dans la rotation.
const formatOf = ({ hands }) =>
  hands.format === "histoire" && hands.operation === "moins" ? "histoire-moins"
    : hands.format || (hands.kind === "trace" ? "tracer" : hands.theme === "observer" && hands.kind === "match" ? "monde" : null);
const DAY = 86400000;
/**
 * Choisit les étapes du jour. On évite ce qui a été vu récemment, et une activité
 * difficile (plusieurs essais ou aide) revient au bout de deux jours.
 */
export function adventurePlan(day, level, bank, history = []) {
  const n = Math.floor(Date.parse(day) / DAY);
  const last = new Map();
  for (const { id, day: seen, hard } of [...history].sort((a, b) => a.day.localeCompare(b.day)))
    if (seen < day) last.set(id, { age: n - Math.floor(Date.parse(seen) / DAY), hard });
  const ids = [], words = new Set(), categories = new Set(), colors = [];
  const byId = new Map(bank.map((q) => [q.id, q]));
  const met = new Set([...last.keys()].map((id) => byId.get(id)).filter(Boolean).map(colorOf));
  const readyForMore = SECONDARY.every((c) => met.has(c));
  const choose = (list, seed, salt) => {
    let best, bestScore = -Infinity;
    for (const q of list) {
      if (ids.includes(q.id)) continue;
      const seen = last.get(q.id);
      const word = q.hands.say || q.hands.target;
      let score = seen ? (seen.hard && seen.age >= 2 ? 130 : seen.age < 3 ? -200 / seen.age : Math.min(seen.age, 90)) : 100;
      // Deux tiers des activités au palier choisi (la moitié en lecture), le reste en révision.
      if (q.hands.palier === level) score += hash(`${seed}p${salt}`) % (salt.startsWith("lettres") ? 2 : 3) ? 40 : -10;
      if (salt.startsWith("lettres") && words.has(word)) score -= 200;
      if (q.hands.category && categories.has(q.hands.category)) score -= 200;
      const color = colorOf(q);
      if (!readyForMore) score -= 150 * colorStage(color);
      if (color) score -= 60 * colors.filter((c) => c === color).length;
      score += (hash(`${seed}${q.id}`) % 1000) / 40;
      if (score > bestScore) [best, bestScore] = [q, score];
    }
    ids.push(best.id);
    words.add(best.hands.say || best.hands.target);
    if (best.hands.category) categories.add(best.hands.category);
    colors.push(colorOf(best));
  };
  const usable = bank.filter((q) => q.hands.palier <= level);
  for (const theme of THEMES)
    STEPS[theme].forEach((formats, i) => {
      const format = formats[(n + i) % formats.length];
      choose(usable.filter((q) => q.hands.theme === theme && formatOf(q) === format), day, `${theme}${i}`);
    });
  return ids;
}
