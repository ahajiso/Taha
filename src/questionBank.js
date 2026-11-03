import { foundationQuestions } from "./foundations.js";
import { workshopQuestions } from "./workshops.js";
// Stable IDs and content: keep v1 items unchanged so past answers remain readable.
const bank = [];
function add(
  id,
  subject,
  skill,
  level,
  prompt,
  options,
  correct,
  explanation,
  art,
) {
  const unique = [...new Set(options.map(String))];
  if (unique.length !== 3 || !unique.includes(String(correct)))
    throw new Error(`Invalid question ${id}`);
  // Rotate choices deterministically: the correct answer is not always in the same position.
  const shift = [...id].reduce((s, c) => s + c.charCodeAt(0), 0) % 3;
  const choices = [...unique.slice(shift), ...unique.slice(0, shift)];
  bank.push({
    id,
    subject,
    skill,
    level,
    prompt,
    options: choices,
    answer: choices.indexOf(String(correct)),
    explanation,
    art,
  });
}
function numeric(id, skill, level, prompt, value, explanation, art) {
  add(
    id,
    "maths",
    skill,
    level,
    prompt,
    [value, value === 0 ? 2 : value - 1, value + 1],
    value,
    explanation,
    art,
  );
}
for (let n = 1; n <= 20; n++)
  numeric(
    `count-v1-${n}`,
    "nombres",
    n <= 6 ? 1 : n <= 12 ? 2 : 3,
    "Combien de pommes vois-tu ?",
    n,
    `En comptant chaque pomme une seule fois, on trouve ${n}.`,
    { type: "count", count: n, symbol: "🍎" },
  );
for (let n = 1; n < 100; n++) {
  numeric(
    `next-v1-${n}`,
    "nombres",
    n < 10 ? 1 : n < 30 ? 2 : 3,
    `Quel nombre vient juste après ${n} ?`,
    n + 1,
    `Après ${n}, on compte ${n + 1}. On ajoute 1.`,
    { type: "sequence", value: `${n} → ?` },
  );
  if (n > 1)
    numeric(
      `before-v1-${n}`,
      "nombres",
      n < 10 ? 1 : n < 30 ? 2 : 3,
      `Quel nombre vient juste avant ${n} ?`,
      n - 1,
      `Juste avant ${n}, il y a ${n - 1}. On enlève 1.`,
      { type: "sequence", value: `? → ${n}` },
    );
}
for (let a = 1; a <= 19; a++)
  for (let b = 1; b <= 20 - a; b++) {
    const sum = a + b,
      level = sum <= 6 ? 1 : sum <= 12 ? 2 : 3;
    numeric(
      `add-v1-${a}-${b}`,
      "calcul",
      level,
      `L’écureuil a ${a} noisette${a > 1 ? "s" : ""} et en trouve ${b}. Combien en a-t-il maintenant ?`,
      sum,
      `${a} + ${b} = ${sum}. On réunit les deux groupes.`,
      { type: "addition", a, b, symbol: "🌰" },
    );
    numeric(
      `subtract-v1-${sum}-${b}`,
      "calcul",
      level,
      `Il y a ${sum} pommes. On en mange ${b}. Combien en reste-t-il ?`,
      a,
      `${sum} − ${b} = ${a}. On enlève ${b} à ${sum}.`,
      { type: "subtraction", a: sum, b, symbol: "🍎" },
    );
  }
for (let n = 2; n <= 20; n++)
  for (let gap = 1; gap <= 3; gap++) {
    const values = [n, n + gap, n + gap * 2];
    add(
      `compare-v1-${n}-${gap}`,
      "maths",
      "nombres",
      n < 7 ? 1 : n < 12 ? 2 : 3,
      "Quel nombre est le plus grand ?",
      values,
      values[2],
      `${values[2]} est plus grand que ${values[0]} et ${values[1]}.`,
      { type: "numbers", values },
    );
  }
const words = [
  ["lapin", "la", "pin", "🐇"],
  ["moto", "mo", "to", "🛵"],
  ["vélo", "vé", "lo", "🚲"],
  ["tapis", "ta", "pis", "🧶"],
  ["pirate", "pi", "rate", "🏴‍☠️"],
  ["robot", "ro", "bot", "🤖"],
  ["tomate", "to", "mate", "🍅"],
  ["salade", "sa", "lade", "🥬"],
  ["lavabo", "la", "vabo", "🚰"],
  ["domino", "do", "mino", "🎲"],
  ["bateau", "ba", "teau", "⛵"],
  ["renard", "re", "nard", "🦊"],
  ["canard", "ca", "nard", "🦆"],
  ["citron", "ci", "tron", "🍋"],
  ["melon", "me", "lon", "🍈"],
  ["ballon", "bal", "lon", "🎈"],
  ["panda", "pan", "da", "🐼"],
  ["tortue", "tor", "tue", "🐢"],
  ["fourmi", "four", "mi", "🐜"],
  ["souris", "sou", "ris", "🐁"],
  ["mouton", "mou", "ton", "🐑"],
  ["hibou", "hi", "bou", "🦉"],
  ["poule", "pou", "le", "🐔"],
  ["singe", "sin", "ge", "🐒"],
  ["cheval", "che", "val", "🐴"],
  ["chameau", "cha", "meau", "🐪"],
  ["sapin", "sa", "pin", "🌲"],
  ["maison", "mai", "son", "🏠"],
  ["soleil", "so", "leil", "☀️"],
  ["nuage", "nu", "age", "☁️"],
];
for (const [i, [word, first, last, symbol]] of words.entries()) {
  const others = words.filter((w) => w[0] !== word);
  add(
    `read-v1-${i}`,
    "francais",
    "lecture",
    i < 10 ? 1 : 2,
    `Quel mot se cache derrière « ${first} + ${last} » ?`,
    [word, others[0][0], others[1][0]],
    word,
    `${first} + ${last} = ${word}. Lis les deux morceaux à la suite.`,
    { type: "syllables", values: [first, last] },
  );
  add(
    `first-v1-${i}`,
    "francais",
    "sons",
    1,
    `Quel morceau commence le mot « ${word} » ?`,
    [first, first === "ma" ? "lu" : "ma", first === "ti" ? "po" : "ti"],
    first,
    `Le mot ${word} commence par « ${first} ».`,
    { type: "word", value: word, symbol },
  );
  add(
    `picture-v1-${i}`,
    "francais",
    "lecture",
    1,
    "Quel mot correspond à cette image ?",
    [word, others[0][0], others[2][0]],
    word,
    `C’est ${word === "salade" ? "une salade" : `le mot « ${word} »`}. Observe l’image puis lis le mot.`,
    { type: "picture", symbol },
  );
}
const sounds = [
  ["m", "maman", "mouton", "moto", "lune", "rat", "mmm"],
  ["l", "lapin", "lune", "lit", "moto", "rat", "lll"],
  ["r", "rat", "robot", "renard", "lune", "moto", "rrr"],
  ["s", "salade", "sapin", "soleil", "maman", "lapin", "sss"],
  ["p", "papa", "poule", "pirate", "soleil", "moto", "ppp"],
  ["t", "tapis", "tomate", "tortue", "poule", "renard", "ttt"],
  ["f", "fourmi", "farine", "fusée", "moto", "salade", "fff"],
  ["v", "vélo", "vache", "valise", "poule", "sapin", "vvv"],
];
for (const [letter, ...rest] of sounds)
  for (let i = 0; i < 3; i++) {
    const sound = rest[5],
      word = rest[i];
    add(
      `sound-v1-${letter}-${i}`,
      "francais",
      "sons",
      1,
      `Quel mot commence par le son « ${sound} » ?`,
      [word, rest[3], rest[4]],
      word,
      `« ${word} » commence par le son de la lettre ${letter}.`,
      { type: "letter", value: letter.toUpperCase(), symbol: "👂" },
    );
  }
const names = ["Lila", "Malo", "Lina", "Sami", "Nina", "Taha"];
const colors = [
  ["rouge", "🔴"],
  ["bleu", "🔵"],
  ["vert", "🟢"],
  ["jaune", "🟡"],
];
for (const [i, name] of names.entries())
  for (const [j, [color, symbol]] of colors.entries()) {
    const other = colors.filter((c) => c[0] !== color);
    add(
      `sentence-v1-${i}-${j}`,
      "francais",
      "lecture",
      2,
      `« ${name} a un ballon ${color}. » De quelle couleur est le ballon ?`,
      [color, other[0][0], other[1][0]],
      color,
      `Dans la phrase, le ballon de ${name} est ${color}.`,
      { type: "story", symbol: "🎈", value: `${name} a un ballon ${color}.` },
    );
    const animals = [
      ["chat", "🐈"],
      ["chien", "🐕"],
      ["lapin", "🐇"],
      ["oiseau", "🐦"],
    ];
    const [animal, animalSymbol] = animals[j];
    add(
      `understand-v1-${i}-${j}`,
      "francais",
      "lecture",
      3,
      `« ${name} donne à manger à son ${animal}. » Quel animal reçoit à manger ?`,
      [animal, animals[(j + 1) % 4][0], animals[(j + 2) % 4][0]],
      animal,
      `C’est le ${animal} de ${name} qui reçoit à manger.`,
      {
        type: "story",
        symbol: "📖",
        value: `${name} donne à manger à son ${animal}.`,
      },
    );
  }
const facts = [
  [
    "vivant",
    "🌱",
    "De quoi une plante a-t-elle besoin pour grandir ?",
    "D’eau et de lumière",
    "De bonbons",
    "De jouets",
    "Les plantes utilisent l’eau et la lumière pour grandir.",
  ],
  [
    "vivant",
    "🌳",
    "Quelle partie d’une plante est dans la terre ?",
    "Les racines",
    "Les fleurs",
    "Les feuilles",
    "Les racines absorbent l’eau du sol.",
  ],
  [
    "vivant",
    "🐔",
    "Quel animal pond des œufs ?",
    "La poule",
    "Le chat",
    "Le lapin",
    "La poule pond des œufs.",
  ],
  [
    "vivant",
    "🐄",
    "Quel est le petit de la vache ?",
    "Le veau",
    "Le poussin",
    "Le chaton",
    "Le petit de la vache est le veau.",
  ],
  [
    "vivant",
    "🐈",
    "Quel est le petit du chat ?",
    "Le chaton",
    "Le veau",
    "Le poulain",
    "Le petit du chat est le chaton.",
  ],
  [
    "vivant",
    "🦋",
    "Que devient la chenille du papillon ?",
    "Un papillon",
    "Un poisson",
    "Une fourmi",
    "La chenille se transforme en papillon après la chrysalide.",
  ],
  [
    "vivant",
    "🐟",
    "Où vit habituellement un poisson ?",
    "Dans l’eau",
    "Dans un nid",
    "Dans une maison",
    "Le poisson vit dans l’eau.",
  ],
  [
    "vivant",
    "👀",
    "Avec quoi voit-on ?",
    "Les yeux",
    "Les oreilles",
    "Le nez",
    "On voit avec les yeux.",
  ],
  [
    "vivant",
    "👂",
    "Avec quoi entend-on ?",
    "Les oreilles",
    "Les pieds",
    "Les yeux",
    "On entend avec les oreilles.",
  ],
  [
    "vivant",
    "👃",
    "Avec quoi sent-on une odeur ?",
    "Le nez",
    "Les mains",
    "Les oreilles",
    "Le nez permet de sentir les odeurs.",
  ],
  [
    "vivant",
    "🦷",
    "Quel geste aide à garder ses dents propres ?",
    "Se brosser les dents",
    "Manger des bonbons",
    "Ne jamais les brosser",
    "Le brossage aide à prendre soin des dents.",
  ],
  [
    "vivant",
    "💧",
    "Quel geste économise l’eau ?",
    "Fermer le robinet pendant le brossage",
    "Laisser couler le robinet",
    "Remplir un seau sans l’utiliser",
    "Fermer le robinet évite de gaspiller l’eau.",
  ],
  [
    "vivant",
    "🦆",
    "Quel animal possède des plumes ?",
    "Le canard",
    "Le chien",
    "La tortue",
    "Le canard est un oiseau : il a des plumes.",
  ],
  [
    "vivant",
    "🐢",
    "Quel animal porte une carapace ?",
    "La tortue",
    "Le chat",
    "Le lapin",
    "La carapace protège la tortue.",
  ],
  [
    "temps",
    "🍂",
    "En quelle saison de nombreux arbres perdent-ils leurs feuilles ?",
    "En automne",
    "Au printemps",
    "En été",
    "En automne, de nombreux arbres perdent leurs feuilles.",
  ],
  [
    "temps",
    "🌷",
    "Quelle saison vient après l’hiver ?",
    "Le printemps",
    "L’automne",
    "L’été",
    "Le printemps vient après l’hiver.",
  ],
  [
    "temps",
    "☀️",
    "Quelle saison vient après le printemps ?",
    "L’été",
    "L’hiver",
    "L’automne",
    "Après le printemps vient l’été.",
  ],
  [
    "temps",
    "❄️",
    "Quelle saison vient après l’automne ?",
    "L’hiver",
    "L’été",
    "Le printemps",
    "Après l’automne vient l’hiver.",
  ],
  [
    "temps",
    "🌅",
    "Quel repas prend-on généralement le matin ?",
    "Le petit-déjeuner",
    "Le dîner",
    "Le goûter",
    "Le petit-déjeuner est le repas du matin.",
  ],
  [
    "temps",
    "🌙",
    "Que voit-on souvent dans le ciel la nuit ?",
    "Des étoiles",
    "Un arc-en-ciel permanent",
    "Des poissons",
    "Les étoiles sont visibles dans le ciel quand il fait nuit et dégagé.",
  ],
  [
    "temps",
    "📅",
    "Combien de jours y a-t-il dans une semaine ?",
    "7",
    "5",
    "10",
    "Une semaine compte 7 jours.",
  ],
  [
    "temps",
    "🗓️",
    "Combien de mois y a-t-il dans une année ?",
    "12",
    "7",
    "4",
    "Une année compte 12 mois.",
  ],
];
for (const [
  i,
  [skill, symbol, prompt, correct, b, c, explanation],
] of facts.entries())
  add(
    `world-v1-${i}`,
    "monde",
    skill,
    i < 14 ? 1 : 2,
    prompt,
    [correct, b, c],
    correct,
    explanation,
    { type: "picture", symbol },
  );
const days = [
  "lundi",
  "mardi",
  "mercredi",
  "jeudi",
  "vendredi",
  "samedi",
  "dimanche",
];
for (let i = 0; i < 7; i++)
  add(
    `day-v1-${i}`,
    "monde",
    "temps",
    1,
    `Quel jour vient après ${days[i]} ?`,
    [days[(i + 1) % 7], days[(i + 2) % 7], days[(i + 3) % 7]],
    days[(i + 1) % 7],
    `Après ${days[i]} vient ${days[(i + 1) % 7]}.`,
    { type: "word", value: days[i], symbol: "📅" },
  );
const english = [
  ["cat", "chat", "🐈"],
  ["dog", "chien", "🐕"],
  ["rabbit", "lapin", "🐇"],
  ["bird", "oiseau", "🐦"],
  ["fish", "poisson", "🐟"],
  ["apple", "pomme", "🍎"],
  ["sun", "soleil", "☀️"],
  ["house", "maison", "🏠"],
  ["tree", "arbre", "🌳"],
  ["book", "livre", "📖"],
];
for (const [i, [en, fr, symbol]] of english.entries()) {
  const b = english[(i + 1) % english.length],
    c = english[(i + 2) % english.length];
  add(
    `english-v1-${i}`,
    "anglais",
    "anglais",
    1,
    `Que veut dire « ${en} » ?`,
    [fr, b[1], c[1]],
    fr,
    `« ${en} » veut dire « ${fr} » en anglais.`,
    { type: "word", value: en, symbol: "💬" },
  );
  add(
    `english-picture-v1-${i}`,
    "anglais",
    "anglais",
    2,
    "Quel mot anglais correspond à cette image ?",
    [en, b[0], c[0]],
    en,
    `« ${en} » veut dire « ${fr} ».`,
    { type: "picture", symbol },
  );
}
for (const [i, [en, fr, symbol]] of [
  ["red", "rouge", "🔴"],
  ["blue", "bleu", "🔵"],
  ["green", "vert", "🟢"],
  ["yellow", "jaune", "🟡"],
  ["pink", "rose", "🩷"],
  ["orange", "orange", "🟠"],
].entries())
  add(
    `english-color-v1-${i}`,
    "anglais",
    "anglais",
    1,
    `Que veut dire « ${en} » ?`,
    [fr, fr === "rouge" ? "bleu" : "rouge", fr === "jaune" ? "vert" : "jaune"],
    fr,
    `« ${en} » veut dire « ${fr} ».`,
    { type: "word", value: en, symbol: "🎨" },
  );
const arts = [
  [
    "🔵 🟡",
    "En peinture, que donne le bleu mélangé au jaune ?",
    "Du vert",
    "Du rouge",
    "Du violet",
    "Le bleu et le jaune donnent du vert.",
  ],
  [
    "🔴 🟡",
    "En peinture, que donne le rouge mélangé au jaune ?",
    "De l’orange",
    "Du bleu",
    "Du vert",
    "Le rouge et le jaune donnent de l’orange.",
  ],
  [
    "🔴 🔵",
    "En peinture, que donne le rouge mélangé au bleu ?",
    "Du violet",
    "Du vert",
    "Du jaune",
    "Le rouge et le bleu donnent du violet.",
  ],
  [
    "🔺",
    "Combien de côtés a un triangle ?",
    "3",
    "4",
    "5",
    "Le triangle a 3 côtés.",
  ],
  [
    "🟧",
    "Combien de côtés a un carré ?",
    "4",
    "3",
    "5",
    "Le carré a 4 côtés de même longueur.",
  ],
  [
    "⚪",
    "Quelle forme ressemble à une roue ?",
    "Le cercle",
    "Le triangle",
    "Le carré",
    "Le cercle est rond, comme une roue.",
  ],
  [
    "🎨",
    "Comment rendre une peinture plus claire ?",
    "Ajouter du blanc",
    "Ajouter du noir",
    "Ajouter du sable",
    "Le blanc éclaircit la couleur de la peinture.",
  ],
  [
    "🥁",
    "Quel instrument frappe-t-on avec des baguettes ?",
    "Le tambour",
    "La flûte",
    "La trompette",
    "On frappe le tambour avec des baguettes ou avec les mains.",
  ],
];
for (const [i, [symbol, prompt, correct, b, c, explanation]] of arts.entries())
  add(
    `arts-v1-${i}`,
    "arts",
    "arts",
    1,
    prompt,
    [correct, b, c],
    correct,
    explanation,
    { type: "picture", symbol },
  );
for (let i = 0; i < 12; i++) {
  const symbols = ["🔴", "🟦", "🔺", "⭐"];
  const a = symbols[i % 4],
    b = symbols[(i + 1) % 4],
    c = symbols[(i + 2) % 4];
  const pattern =
    i < 4 ? [a, b, a, b] : i < 8 ? [a, a, b, a, a, b] : [a, b, c, a, b, c];
  const correct = i < 8 ? a : a;
  add(
    `rhythm-v1-${i}`,
    "arts",
    "arts",
    i < 4 ? 1 : i < 8 ? 2 : 3,
    "Quel symbole vient ensuite ?",
    [a, b, c],
    correct,
    "Le même petit groupe se répète. Repars du début du groupe.",
    { type: "pattern", values: pattern },
  );
}
bank.push(...workshopQuestions, ...foundationQuestions);
export const questionBank = bank;
export const questionById = new Map(bank.map((q) => [q.id, q]));
export const skills = {
  sensoriel: "Observer et associer",
  "lecture-jeu": "Lire, jouer et comprendre",
  problemes: "Résoudre un petit problème",
  ecriture: "Écrire et inventer",
  sciences: "Observer et comprendre les sciences",
  sons: "Écouter les sons",
  lecture: "Lire et comprendre",
  nombres: "Se repérer dans les nombres",
  calcul: "Additionner et soustraire",
  vivant: "Découvrir le vivant",
  temps: "Se repérer dans le temps",
  anglais: "Premiers mots anglais",
  arts: "Couleurs, formes et rythmes",
};
