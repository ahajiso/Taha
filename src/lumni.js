// v6 : activités alignées sur les objectifs CP présentés par Lumni (lumni.fr/primaire/cp).
// Français : lecture et sons, syllabes. Maths : nombres jusqu'à 100, dizaines, calcul mental.
// Questionner le monde : temps, espace, corps, vivant, matière, objets.
// Les identifiants publiés ne doivent jamais être réécrits.

const hash = (text) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const rotate = (list, seed) => {
  const shift = hash(seed) % list.length;
  return [...list.slice(shift), ...list.slice(0, shift)];
};
const THEMES = {
  compter: { subject: "maths", art: "🔵" },
  lettres: { subject: "francais", art: "🔤" },
  observer: { subject: "monde", art: "🟡" },
};

export const lumniQuestions = [];
function make(id, theme, skill, title, prompt, hands, level, objectif) {
  lumniQuestions.push({
    id: `base-v6-${id.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`,
    subject: THEMES[theme].subject,
    skill,
    level,
    mode: "hands",
    prompt,
    options: ["Activité réalisée", "À reprendre", "Avec un adulte"],
    answer: 0,
    explanation: "Tu as essayé et observé. Tu peux recommencer quand tu veux.",
    art: { type: "picture", symbol: THEMES[theme].art },
    hands: { ...hands, theme, title, palier: level, objectif },
  });
}
const choice = (value, extra = {}) => ({ value: String(value), label: String(value), ...extra });

/* ---------- Français : les sons (Lumni « Lecture : le son… », quiz « in, oi, oin, ui ») ---------- */
// say : ce que la voix prononce pour aider à entendre le son.
export const SOUNDS = {
  ou: { say: "ou", hint: "ou, comme dans hibou", level: 1 },
  on: { say: "on", hint: "on, comme dans pont", level: 1 },
  ch: { say: "che", hint: "che, comme dans chocolat", level: 1 },
  an: { say: "an", hint: "an, comme dans maman", level: 2 },
  oi: { say: "oi", hint: "oi, comme dans moi", level: 2 },
  in: { say: "in", hint: "in, comme dans jardin", level: 3 },
  eau: { say: "o", hint: "o, comme dans seau", level: 3 },
};
const soundWords = [
  ["loup", "🐺", "ou"], ["poule", "🐔", "ou"], ["roue", "🛞", "ou"], ["bouche", "👄", "ou"],
  ["mouton", "🐑", "on"], ["ballon", "🎈", "on"], ["poisson", "🐟", "on"], ["citron", "🍋", "on"],
  ["chat", "🐱", "ch"], ["cheval", "🐴", "ch"], ["chaussette", "🧦", "ch"], ["vache", "🐄", "ch"],
  ["éléphant", "🐘", "an"], ["gant", "🧤", "an"], ["pantalon", "👖", "an"], ["orange", "🍊", "an"],
  ["roi", "🤴", "oi"], ["étoile", "⭐", "oi"], ["poire", "🍐", "oi"], ["oiseau", "🐦", "oi"],
  ["lapin", "🐰", "in"], ["sapin", "🎄", "in"], ["raisin", "🍇", "in"], ["dauphin", "🐬", "in"],
  ["bateau", "⛵", "eau"], ["gâteau", "🎂", "eau"], ["cadeau", "🎁", "eau"], ["chapeau", "🎩", "eau"],
];
const soundKeys = Object.keys(SOUNDS);
for (const [word, symbol, sound] of soundWords) {
  const level = SOUNDS[sound].level;
  // Les distracteurs viennent des sons du même palier (ou du suivant), jamais d'un son présent dans le mot.
  const fits = (s) => s !== sound && !word.includes(s);
  let pool = soundKeys.filter((s) => fits(s) && SOUNDS[s].level <= level);
  if (pool.length < 2) pool = soundKeys.filter((s) => fits(s) && SOUNDS[s].level <= level + 1);
  const others = rotate(pool, word).slice(0, 2);
  make(
    `son-${word}`,
    "lettres",
    "sons",
    "La chasse aux sons",
    `Écoute bien : « ${word} ». Quel son entends-tu ?`,
    {
      kind: "match",
      symbol,
      say: word,
      target: sound,
      choices: rotate([sound, ...others], `${word}-c`).map((s) => choice(s, { say: SOUNDS[s].hint })),
      demo: `Voici « ${word} ». Dis le mot lentement, en tapant dans tes mains. Dans « ${word} », on entend le son « ${SOUNDS[sound].say} ». Il s'écrit ${sound}.`,
      feedback: `Oui ! « ${word} » contient le son « ${SOUNDS[sound].say} », qui s'écrit ${sound}.`,
      offline: `Avec un adulte, cherche dans la maison trois objets dont le nom contient le son « ${SOUNDS[sound].say} ».`,
    },
    level,
    `Lecture : reconnaître le son « ${sound} »`,
  );
}

/* ---------- Français : première syllabe (jeu Lumni « Trouve la première syllabe ») ---------- */
const firstSyllables = [
  ["lapin", "🐰", "la", ["la", "li", "lo"]],
  ["moto", "🏍️", "mo", ["ma", "mi", "mo"]],
  ["tomate", "🍅", "to", ["ta", "to", "tu"]],
  ["vélo", "🚲", "vé", ["va", "vé", "vi"]],
  ["pirate", "🏴‍☠️", "pi", ["pa", "pi", "po"]],
  ["robot", "🤖", "ro", ["ra", "ri", "ro"]],
  ["salade", "🥗", "sa", ["sa", "si", "so"]],
  ["lune", "🌙", "lu", ["la", "lu", "li"]],
  ["banane", "🍌", "ba", ["ba", "bi", "bo"]],
  ["canard", "🦆", "ca", ["ca", "co", "cu"]],
  ["fusée", "🚀", "fu", ["fa", "fi", "fu"]],
  ["domino", "🎲", "do", ["da", "di", "do"]],
  ["girafe", "🦒", "gi", ["ga", "gi", "go"]],
  ["navire", "🚢", "na", ["na", "ni", "no"]],
];
for (const [word, symbol, target, list] of firstSyllables)
  make(
    `syllabe1-${word}`,
    "lettres",
    "sons",
    "Le début des mots",
    `Par quelle syllabe commence « ${word} » ?`,
    {
      kind: "match",
      symbol,
      say: word,
      target,
      choices: list.map((s) => choice(s, { say: s })),
      demo: `Écoute « ${word} ». Coupe le mot en morceaux en tapant dans tes mains. Le premier morceau est « ${target} ».`,
      feedback: `Bravo : « ${word} » commence par « ${target} ».`,
      offline: `Avec un adulte, trouve un prénom qui commence par « ${target} ».`,
    },
    ["navire", "girafe", "domino", "fusée"].includes(word) ? 2 : 1,
    "Lecture : trouver la première syllabe d'un mot",
  );

/* ---------- Français : compter les syllabes (jeu Lumni « Un mot, deux syllabes ») ---------- */
// Mots choisis pour que les syllabes orales et écrites coïncident (pas de e muet final).
const clapWords = [
  ["chat", "🐱", 1], ["train", "🚆", 1], ["pain", "🍞", 1], ["loup", "🐺", 1],
  ["lapin", "🐰", 2], ["moto", "🏍️", 2], ["ballon", "🎈", 2], ["tortue", "🐢", 2], ["vélo", "🚲", 2], ["sapin", "🎄", 2],
  ["papillon", "🦋", 3], ["éléphant", "🐘", 3], ["kangourou", "🦘", 3], ["ananas", "🍍", 3], ["domino", "🎲", 3],
  ["télévision", "📺", 4], ["ordinateur", "💻", 4],
];
const cut = {
  chat: "chat", train: "train", pain: "pain", loup: "loup", lapin: "la-pin", moto: "mo-to", ballon: "bal-lon",
  tortue: "tor-tue", vélo: "vé-lo", sapin: "sa-pin", papillon: "pa-pil-lon", éléphant: "é-lé-phant",
  kangourou: "kan-gou-rou", ananas: "a-na-nas", domino: "do-mi-no", télévision: "té-lé-vi-sion", ordinateur: "or-di-na-teur",
};
for (const [word, symbol, count] of clapWords)
  make(
    `taper-${word}`,
    "lettres",
    "sons",
    "Le tambour des syllabes",
    `Tape une fois sur le tambour pour chaque syllabe de « ${word} ».`,
    {
      kind: "clap",
      symbol,
      say: word,
      target: String(count),
      demo: `Écoute « ${word} » : ${cut[word]}. On tape ${count} fois${count === 1 ? ", c'est un mot d'une seule syllabe" : ""}.`,
      feedback: `« ${word} » se dit ${cut[word]} : ${count} syllabe${count > 1 ? "s" : ""}.`,
      offline: `Avec un adulte, dis ton prénom en tapant dans tes mains. Combien de syllabes ?`,
    },
    count >= 4 ? 3 : count === 3 ? 2 : 1,
    "Lecture : découper un mot en syllabes",
  );

/* ---------- Français : construire des mots avec les sons complexes ---------- */
const soundBuild = [
  ["loup", "🐺", 1], ["chat", "🐱", 1], ["roi", "🤴", 2], ["vache", "🐄", 2],
  ["lapin", "🐰", 3], ["mouton", "🐑", 3], ["gâteau", "🎂", 3], ["ballon", "🎈", 2],
];
for (const [word, symbol, level] of soundBuild)
  make(
    `fabrique-${word}`,
    "lettres",
    "lecture",
    "La fabrique des mots",
    `Construis le mot ${word}.`,
    {
      kind: "word",
      word,
      symbol,
      target: word,
      say: word,
      demo: `Voici le mot ${word}. Certaines lettres vont ensemble pour faire un seul son. Regarde-les de gauche à droite.`,
      feedback: `Tu as construit « ${word} » !`,
      offline: `Écris ${word} avec des lettres découpées ou de la pâte à modeler, puis lis-le à un adulte.`,
    },
    level,
    "Écriture : encoder un mot avec des sons complexes",
  );

/* ---------- Maths : dizaines et unités (jeu Lumni « Centaines, dizaines, unités ») ---------- */
const tensTargets = {
  1: [7, 8, 9, 10],
  2: [12, 14, 15, 17, 20, 21, 23, 26, 30, 32, 35, 38],
  3: [24, 31, 43, 47, 52, 56, 60, 64, 69, 71, 75, 80, 83, 88, 92, 99],
};
for (const [level, list] of Object.entries(tensTargets))
  for (const n of list) {
    const d = Math.floor(n / 10), u = n % 10;
    make(
      `dizaines-${n}`,
      "compter",
      "nombres",
      "Les paquets de dix",
      `Construis le nombre ${n} avec des paquets de dix et des cubes.`,
      {
        kind: "tens",
        target: String(n),
        quantity: n,
        say: String(n),
        demo: `Dix cubes font un paquet de dix. ${n}, c'est ${d} paquet${d > 1 ? "s" : ""} de dix et ${u} cube${u > 1 ? "s" : ""}.`,
        feedback: `${n} = ${d} dizaine${d > 1 ? "s" : ""} et ${u} unité${u > 1 ? "s" : ""}.`,
        offline: `Avec un adulte, fais des paquets de dix pailles ou crayons avec un élastique, puis montre ${n}.`,
      },
      Number(level),
      "Nombres : dizaines et unités",
    );
  }

/* ---------- Maths : bataille de nombres (jeu Lumni « Bataille de nombres ») ---------- */
const battles = {
  1: [[3, 5], [7, 4], [2, 9], [6, 8], [10, 7], [5, 1]],
  2: [[12, 21], [18, 15], [30, 13], [24, 27], [19, 31], [16, 26]],
  3: [[45, 54], [67, 76], [38, 83], [90, 59], [72, 27], [61, 16], [99, 89]],
};
for (const [level, list] of Object.entries(battles))
  for (const [a, b] of list) {
    const big = Math.max(a, b);
    make(
      `bataille-${a}-${b}`,
      "compter",
      "nombres",
      "La bataille de nombres",
      `Quel nombre est le plus grand : ${a} ou ${b} ?`,
      {
        kind: "match",
        symbol: "🃏",
        display: `${a}   ?   ${b}`,
        target: String(big),
        choices: [choice(a), choice(b)],
        demo: big >= 10
          ? "Pour comparer, regarde d'abord les dizaines (le chiffre de gauche). Si elles sont pareilles, regarde les unités."
          : "Le plus grand nombre est celui qui vient le plus tard quand on compte.",
        feedback: `${big} est plus grand que ${Math.min(a, b)}.`,
        offline: "Joue à la bataille avec un jeu de cartes et un adulte : la plus grande carte gagne.",
      },
      Number(level),
      "Nombres : comparer deux nombres",
    );
  }

/* ---------- Maths : le train des nombres (jeu Lumni « Le train des nombres », droite graduée) ---------- */
const trains = { 1: [2, 4, 5, 7], 2: [9, 13, 17, 24, 28], 3: [38, 46, 59, 69, 77, 88, 95] };
for (const [level, list] of Object.entries(trains))
  for (const start of list) {
    const missing = start + 2;
    const seq = [start, start + 1, "?", start + 3];
    make(
      `train-${start}`,
      "compter",
      "nombres",
      "Le train des nombres",
      `Quel nombre manque dans le train : ${start}, ${start + 1}, … , ${start + 3} ?`,
      {
        kind: "match",
        symbol: "🚂",
        display: seq.join("  ·  "),
        target: String(missing),
        choices: rotate([missing, missing + 1, missing - 2], `train-${start}`).map((n) => choice(n)),
        demo: "Dans le train, chaque wagon porte le nombre suivant : on avance de un en un.",
        feedback: `Après ${start + 1} vient ${missing}.`,
        offline: "Avec un adulte, comptez à voix haute en marchant : un pas pour chaque nombre.",
      },
      Number(level),
      "Nombres : suite des nombres et droite graduée",
    );
  }

/* ---------- Maths : calcul mental — compléments à 10 et doubles (Lumni « tables d'addition », « doubles ») ---------- */
for (let a = 1; a <= 9; a++) {
  const b = 10 - a;
  make(
    `complement-${a}`,
    "compter",
    "calcul",
    "Les amis de dix",
    `Combien faut-il ajouter à ${a} pour faire 10 ?`,
    {
      kind: "match",
      symbol: "🖐️",
      display: `${a} + ? = 10`,
      target: String(b),
      choices: rotate([b, b + 1, b - 1], `comp-${a}`).map((n) => choice(n)),
      demo: "Montre tes dix doigts. Baisse les doigts déjà comptés : ceux qui restent levés complètent jusqu'à dix.",
      feedback: `${a} + ${b} = 10. ${a} et ${b} sont des amis de dix !`,
      offline: "Avec 10 bouchons, cache-en quelques-uns sous un bol. L'autre joueur devine combien sont cachés.",
    },
    a >= 3 && a <= 7 ? 1 : 2,
    "Calcul mental : compléments à 10",
  );
}
for (let a = 1; a <= 10; a++) {
  const d = a * 2;
  make(
    `double-${a}`,
    "compter",
    "calcul",
    "Les doubles jumeaux",
    `Combien font ${a} + ${a} ?`,
    {
      kind: "match",
      symbol: "👯",
      display: `${a} + ${a} = ?`,
      target: String(d),
      choices: rotate([d, d + 1, d - 1], `double-${a}`).map((n) => choice(n)),
      demo: `Un double, c'est le même nombre deux fois. Mets ${a} objets dans chaque main, puis compte tout.`,
      feedback: `Le double de ${a}, c'est ${d}.`,
      offline: "Avec des dominos doubles, cherche ceux qui ont le même nombre de points des deux côtés.",
    },
    a <= 3 ? 1 : a <= 5 ? 2 : 3,
    "Calcul mental : les doubles",
  );
}

/* ---------- Questionner le monde (Lumni : se situer dans le temps et l'espace, corps humain,
   animaux et végétaux, matière, objets techniques) ---------- */
const world = [
  // [id, catégorie, image, présentation, question, bonne réponse, icône, autre, icône, autre, icône, activité]
  ["lundi", "temps", "🗓️", "Les jours de la semaine reviennent toujours dans le même ordre : lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.",
    "Quel jour vient juste après lundi ?", "Mardi", "2️⃣", "Dimanche", "7️⃣", "Jeudi", "4️⃣",
    "Chante la comptine des jours de la semaine avec un adulte."],
  ["vendredi", "temps", "🗓️", "La semaine : lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.",
    "Quel jour vient juste avant vendredi ?", "Jeudi", "4️⃣", "Samedi", "6️⃣", "Lundi", "1️⃣",
    "Regarde un calendrier avec un adulte et trouve le jour d'aujourd'hui."],
  ["hiver", "temps", "☃️", "Il y a quatre saisons : le printemps, l'été, l'automne et l'hiver. En hiver, il fait froid et il peut neiger.",
    "Dans quelle saison fait-on un bonhomme de neige ?", "L'hiver", "❄️", "L'été", "☀️", "Le printemps", "🌸",
    "Dessine un arbre en hiver et le même arbre au printemps."],
  ["ete", "temps", "🏖️", "En été, les journées sont longues et il fait chaud.",
    "Dans quelle saison va-t-on souvent se baigner à la mer ?", "L'été", "☀️", "L'hiver", "❄️", "L'automne", "🍂",
    "Avec un adulte, range des habits : ceux pour l'été, ceux pour l'hiver."],
  ["matin", "temps", "🌅", "La journée a des moments : le matin, le midi, l'après-midi, le soir et la nuit.",
    "Quand prends-tu ton petit-déjeuner ?", "Le matin", "🌅", "La nuit", "🌙", "Le soir", "🌆",
    "Raconte ta journée à un adulte dans l'ordre : le matin, le midi, le soir."],
  ["droite", "espace", "🚸", "Pour traverser la rue, on passe sur le passage piéton, en donnant la main à un adulte, et on regarde des deux côtés.",
    "Où traverse-t-on la rue ?", "Sur le passage piéton", "🚸", "Entre deux voitures", "🚗", "En courant n'importe où", "🏃",
    "Sur le trajet de l'école, montre à un adulte où se trouve le passage piéton."],
  ["plan", "espace", "🗺️", "Une carte ou un plan montre un lieu vu d'en haut, comme un oiseau qui vole.",
    "Qu'est-ce qui aide à trouver son chemin ?", "Une carte", "🗺️", "Une cuillère", "🥄", "Un oreiller", "🛏️",
    "Dessine le plan de ta chambre, vue d'en haut, avec un adulte."],
  ["dents", "corps", "🦷", "Les dents servent à couper et à mâcher les aliments. On les brosse matin et soir.",
    "Avec quoi mâches-tu ta pomme ?", "Les dents", "🦷", "Les oreilles", "👂", "Les cheveux", "💇",
    "Brosse-toi les dents en comptant jusqu'à 60 deux fois, avec un adulte."],
  ["coeur", "corps", "❤️", "Le cœur est un muscle. Il bat plus vite quand on court.",
    "Que fait ton cœur quand tu cours vite ?", "Il bat plus vite", "💓", "Il s'arrête", "⏹️", "Il devient bleu", "💙",
    "Pose ta main sur ton cœur, saute 10 fois, puis sens-le battre plus vite."],
  ["sommeil", "corps", "😴", "Dormir aide le corps à grandir et à se reposer. Un enfant de CP a besoin de dormir longtemps chaque nuit.",
    "Qu'est-ce qui aide ton corps à se reposer ?", "Bien dormir", "😴", "Regarder un écran tard", "📱", "Ne pas manger", "🚫",
    "Avec un adulte, prépare un petit rituel calme avant de dormir."],
  ["chenille", "vivant", "🐛", "La chenille grandit, fabrique un cocon, puis devient un papillon. Elle change de forme.",
    "Que devient la chenille ?", "Un papillon", "🦋", "Un poisson", "🐟", "Une fleur", "🌸",
    "Observe une image du cycle de vie du papillon et raconte-la dans l'ordre."],
  ["tetard", "vivant", "🐸", "Le têtard vit dans l'eau. Ses pattes poussent et il devient une grenouille.",
    "Que devient le têtard ?", "Une grenouille", "🐸", "Un oiseau", "🐦", "Un chat", "🐱",
    "Avec un adulte, regarde une vidéo d'un têtard qui se transforme."],
  ["vache", "vivant", "🐄", "La vache est herbivore : elle mange de l'herbe.",
    "Que mange la vache ?", "De l'herbe", "🌿", "De la viande", "🍖", "Des cailloux", "🪨",
    "Classe des animaux en photos : ceux qui mangent des plantes, ceux qui mangent d'autres animaux."],
  ["oeuf", "vivant", "🥚", "Certains animaux naissent dans un œuf : les oiseaux, les tortues, les poissons…",
    "Quel animal sort d'un œuf ?", "Le poussin", "🐥", "Le chaton", "🐱", "Le chiot", "🐶",
    "Cherche avec un adulte d'autres animaux qui pondent des œufs."],
  ["fruit", "vivant", "🍎", "Dans une pomme, il y a des pépins : ce sont les graines du pommier.",
    "Que trouve-t-on au cœur de la pomme ?", "Des pépins", "🌰", "Des cailloux", "🪨", "Des plumes", "🪶",
    "Coupe une pomme avec un adulte et compte ses pépins."],
  ["metal", "matiere", "🔑", "Les objets sont faits de matières : le bois, le métal, le plastique, le verre, le tissu…",
    "Quel objet est en métal ?", "La clé", "🔑", "Le pull", "🧶", "La feuille", "📄",
    "Fais une chasse aux matières : trouve un objet en bois, un en métal, un en tissu."],
  ["aimant", "matiere", "🧲", "Un aimant attire certains objets en métal, comme les trombones.",
    "Qu'est-ce qu'un aimant peut attirer ?", "Un trombone", "📎", "Une gomme", "🧽", "Un bouchon en liège", "🟤",
    "Avec un aimant de frigo, teste quels objets il attire (jamais près d'un écran)."],
  ["eau", "matiere", "💧", "L'eau peut être liquide, solide (la glace) ou devenir de la vapeur quand on la chauffe.",
    "Que voit-on au-dessus d'une casserole d'eau très chaude ?", "De la vapeur", "♨️", "Du sable", "🏜️", "Des glaçons", "🧊",
    "Avec un adulte (attention, c'est chaud !), observe la vapeur d'une bouilloire de loin."],
  ["electricite", "objets", "💡", "Certains objets ont besoin d'électricité pour fonctionner : une lampe, un réfrigérateur… L'électricité peut être dangereuse.",
    "Quel objet a besoin d'électricité ?", "La lampe", "💡", "Le crayon", "✏️", "Le ballon", "⚽",
    "Avec un adulte, fais la liste des objets électriques de la cuisine. On ne touche jamais une prise."],
  ["roue", "objets", "🛞", "La roue permet de déplacer facilement des objets lourds.",
    "Qu'est-ce qui aide le vélo à avancer ?", "Les roues", "🛞", "Les ailes", "🪽", "Les nageoires", "🐟",
    "Fais rouler une petite voiture, puis essaie de la pousser sans roues (dans une boîte)."],
  ["tri", "objets", "♻️", "On trie les déchets pour les recycler : le papier et les emballages vont dans le bac de tri.",
    "Où jette-t-on une bouteille en plastique vide ?", "Dans le bac de tri", "♻️", "Dans la nature", "🌳", "Dans la mer", "🌊",
    "Avec un adulte, aide à trier les emballages de la maison."],
];
export const WORLD_CATEGORIES = {
  temps: "Se situer dans le temps",
  espace: "Se situer dans l'espace",
  corps: "Le corps humain",
  vivant: "Les animaux et les végétaux",
  matiere: "La matière",
  objets: "Les objets techniques",
};
for (const [id, category, symbol, demo, prompt, target, icon, b, bi, c, ci, offline] of world)
  make(
    `monde-${id}`,
    "observer",
    "sciences",
    "Le grand tour du monde",
    prompt,
    {
      kind: "match",
      category,
      symbol,
      demo,
      target,
      choices: rotate(
        [{ value: target, label: target, symbol: icon }, { value: b, label: b, symbol: bi }, { value: c, label: c, symbol: ci }],
        id,
      ),
      feedback: demo,
      offline,
    },
    1,
    `Questionner le monde : ${WORLD_CATEGORIES[category]}`,
  );
