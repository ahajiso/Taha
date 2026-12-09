import { lumniQuestions } from "./lumni.js";
// Small, stable exercises inspired by concrete manipulation, not a Montessori certification.
export const foundationQuestions = [];
function add(id, theme, subject, skill, title, prompt, hands) {
  foundationQuestions.push({
    id: `base-v3-${id}`,
    subject,
    skill,
    level: 1,
    mode: "hands",
    prompt,
    options: ["Activité réalisée", "À reprendre", "Avec un adulte"],
    answer: 0,
    explanation: "Tu as essayé et observé. Tu peux recommencer quand tu veux.",
    art: {
      type: "picture",
      symbol: theme === "compter" ? "🔵" : theme === "lettres" ? "🔤" : "🟡",
    },
    hands: { ...hands, theme, title },
  });
}
for (let n = 1; n <= 10; n++)
  add(
    `quantite-${n}`,
    "compter",
    "maths",
    "nombres",
    "Je compte",
    `Pose ${n} bille${n > 1 ? "s" : ""}.`,
    {
      kind: "quantity",
      target: String(n),
      quantity: n,
      demo: `Voici ${n} bille${n > 1 ? "s" : ""}. Une place pour chaque bille.`,
      offline: `Sur la table, pose ${n} bouchon${n > 1 ? "s" : ""}. Compte-les en les touchant.`,
    },
  );
for (const letter of ["a", "i", "o", "e", "u"])
  add(
    `lettre-${letter}`,
    "lettres",
    "francais",
    "sons",
    "Je joue avec les lettres",
    `Retrouve le ${letter}.`,
    {
      kind: "letter",
      target: letter,
      choices: (() => {
        const list = ["a", "i", "o", "e", "u"]
          .filter((l) => l !== letter)
          .slice(0, 2)
          .concat(letter);
        const shift = ["a", "i", "o", "e", "u"].indexOf(letter) % 3;
        return [...list.slice(shift), ...list.slice(0, shift)];
      })(),
      demo: `Voici la lettre ${letter}. Suis sa forme avec le doigt.`,
      say: letter,
      offline: `Un adulte peut montrer comment tracer un ${letter}. Essaie ensuite sur une feuille.`,
    },
  );
for (const [word, symbol] of [
  ["sac", "🎒"],
  ["bol", "🥣"],
  ["mur", "🧱"],
  ["fil", "🧵"],
  ["bus", "🚌"],
])
  add(
    `mot-${word}`,
    "lettres",
    "francais",
    "lecture",
    "Je construis un petit mot",
    "Construis ce mot.",
    {
      kind: "word",
      target: word,
      word,
      symbol,
      demo: `Voici le mot ${word}. Observe les trois lettres.`,
      offline: `Avec un adulte, construis ${word} avec trois lettres découpées, puis essaie de le copier sur papier.`,
    },
  );
const colors = [
  ["rouge", "#df796f"],
  ["bleu", "#6e9fc2"],
  ["jaune", "#e7bd60"],
];
for (const [name, color] of colors)
  add(
    `couleur-${name}`,
    "observer",
    "monde",
    "sensoriel",
    "J’observe",
    `Retrouve le ${name}.`,
    {
      kind: "color",
      target: name,
      color,
      choices: colors.map(([value, color]) => ({ value, color })),
      demo: `Voici du ${name}. Observe cette couleur.`,
      offline: `Cherche un objet ${name} dans la pièce avec un adulte.`,
    },
  );
for (const [shape, label] of [
  ["circle", "rond"],
  ["square", "carré"],
  ["triangle", "triangle"],
])
  add(
    `forme-${shape}`,
    "observer",
    "monde",
    "sensoriel",
    "J’observe",
    `Retrouve le ${label}.`,
    {
      kind: "shape",
      target: shape,
      shape,
      choices: [
        { value: "circle", label: "rond" },
        { value: "square", label: "carré" },
        { value: "triangle", label: "triangle" },
      ],
      demo: `Voici un ${label}. Observe son contour.`,
      offline: `Avec un adulte, trouve un objet qui ressemble à un ${label}.`,
    },
  );
for (const [name, color] of colors)
  add(
    `tri-${name}`,
    "observer",
    "monde",
    "sensoriel",
    "Je trie",
    "Garde seulement les billes de cette couleur.",
    {
      kind: "sort",
      target: "0,3",
      color,
      items: [
        color,
        colors.find((c) => c[0] !== name)[1],
        colors.filter((c) => c[0] !== name)[1][1],
        color,
      ],
      demo: `Regarde le ${name}. Nous gardons les billes ${name === "rouge" ? "rouges" : name === "bleu" ? "bleues" : "jaunes"}.`,
      offline: `Trie quelques objets par couleur avec un adulte. Garde une seule couleur à la fois.`,
    },
  );
export const isFoundationIds = (ids) =>
  Array.isArray(ids) &&
  ids.length > 0 &&
  ids.every((id) => foundationQuestions.some((q) => q.id === id));
export function createFoundationPlan(day, level = 1) {
  if (![1, 2, 3].includes(level)) throw new Error("Palier invalide.");
  const n = Math.floor(Date.parse(day) / 86400000);
  const qty =
    level === 1 ? 1 + (n % 3) : level === 2 ? 1 + (n % 5) : 1 + (n % 10);
  const letters = level === 1 ? ["a", "i", "o"] : ["a", "i", "o", "e", "u"];
  const letter =
    level === 3
      ? `mot-${["sac", "bol", "mur", "fil", "bus"][n % 5]}`
      : `lettre-${letters[n % letters.length]}`;
  const observe =
    level === 1
      ? `couleur-${colors[n % 3][0]}`
      : level === 2
        ? `forme-${["circle", "square", "triangle"][n % 3]}`
        : `tri-${colors[n % 3][0]}`;
  return {
    day,
    round: 99 + level,
    questionIds: [
      `base-v3-quantite-${qty}`,
      `base-v3-${letter}`,
      `base-v3-${observe}`,
    ],
  };
}
export const foundationLabel = (theme) =>
  ({
    compter: "Je compte",
    lettres: "Je joue avec les lettres",
    observer: "J’observe",
  })[theme];

// v4 adds longer CP journeys. Published v3 IDs and plans remain readable.
function journey(id, theme, skill, title, prompt, hands, level = 1) {
  add(
    id,
    theme,
    theme === "compter" ? "maths" : theme === "lettres" ? "francais" : "monde",
    skill,
    title,
    prompt,
    hands,
  );
  const q = foundationQuestions.at(-1);
  q.id = q.id.replace("base-v3-", "base-v4-");
  q.hands.palier = level;
  q.level = level;
}
for (let level = 1; level <= 3; level++) {
  const max = [0, 6, 10, 20][level];
  for (let n = 2; n <= max; n++) {
    journey(
      `compter-${level}-${n}`,
      "compter",
      "nombres",
      "Le marché des nombres",
      `Prépare ${n} billes pour le marché.`,
      {
        kind: "quantity",
        quantity: n,
        target: String(n),
        demo: "Compte les objets un par un. Tu peux toucher chaque bille pour ne pas en oublier.",
        offline: `Prépare ${n} objets sur la table, puis fais deux petits groupes.`,
      },
      level,
    );
    for (const operation of ["plus", "moins"])
      for (let b = 1; b <= Math.min(n - 1, 4); b++) {
        const result = operation === "plus" ? n + b : n - b;
        if (result > max) continue;
        journey(
          `histoire-${level}-${operation}-${n}-${b}`,
          "compter",
          "problemes",
          "Les paniers de Taha",
          operation === "plus"
            ? `Tu as ${n} pommes. Tu en reçois ${b}. Combien en as-tu maintenant ?`
            : `Tu as ${n} pommes. Tu en donnes ${b}. Combien en reste-t-il ?`,
          {
            kind: "story",
            quantity: result,
            target: String(result),
            initial: n,
            change: b,
            operation,
            symbol: "🍎",
            demo:
              operation === "plus"
                ? "Quand tu reçois des pommes, tu les ajoutes à ton panier. Compte toutes les pommes ensemble."
                : "Quand tu donnes des pommes, tu les retires du panier. Compte celles qui restent.",
            feedback: `${n} ${operation === "plus" ? "+" : "−"} ${b} = ${result}. Il y a maintenant ${result} pommes.`,
            offline: `Rejoue cette histoire avec ${n} bouchons et un adulte.`,
          },
          level,
        );
      }
  }
}
// Keep published exercises readable; new plans use varied story contexts.
const storyContexts = [
  { id: "bus", symbol: "🧒", title: "Le voyage en bus", unit: "enfants",
    plus: (a, b) => `Dans le bus, il y a ${a} enfants. À l’arrêt, ${b} enfants montent. Combien d’enfants sont dans le bus maintenant ?`,
    moins: (a, b) => `Dans le bus, il y a ${a} enfants. À l’arrêt, ${b} enfants descendent. Combien d’enfants restent dans le bus ?` },
  { id: "jardin", symbol: "🌷", title: "Le jardin fleuri", unit: "fleurs",
    plus: (a, b) => `Taha a planté ${a} fleurs. Il en plante encore ${b}. Combien de fleurs a-t-il plantées en tout ?`,
    moins: (a, b) => `Il y a ${a} fleurs dans le jardin. Taha en cueille ${b} pour un bouquet. Combien de fleurs restent dans le jardin ?` },
  { id: "billes", symbol: "🔵", title: "Les billes de Taha", unit: "billes",
    plus: (a, b) => `Taha a ${a} billes. Un ami lui donne ${b} billes. Combien de billes Taha a-t-il maintenant ?`,
    moins: (a, b) => `Taha a ${a} billes. Il donne ${b} billes à un ami. Combien de billes lui reste-t-il ?` },
  { id: "gouter", symbol: "🍪", title: "Le goûter", unit: "biscuits",
    plus: (a, b) => `Il y a ${a} biscuits sur une assiette et ${b} sur une autre. Combien de biscuits y a-t-il en tout ?`,
    moins: (a, b) => `Il y a ${a} biscuits sur une assiette. Les enfants en mangent ${b}. Combien de biscuits restent sur l’assiette ?` },
];
for (const q of [...foundationQuestions].filter(q => q.hands.kind === "story")) {
  const h = q.hands;
  for (const context of storyContexts) {
    foundationQuestions.push({
      ...q,
      id: q.id.replace("base-v4-", "base-v5-") + "-" + context.id,
      prompt: context[h.operation](h.initial, h.change),
      hands: { ...h, title: context.title, symbol: context.symbol, unit: context.unit,
        feedback: `${h.initial} ${h.operation === "plus" ? "+" : "−"} ${h.change} = ${h.target}. Il reste maintenant ${h.target} ${context.unit}.`,
        demo: "Lis ou écoute l’histoire. Cherche ce que tu connais et ce que tu dois trouver. Tu peux calculer ou utiliser les objets pour t’aider.",
        offline: `Représente cette histoire avec ${h.initial} objets, puis ajoute ou retire ${h.change} objets. Explique ton calcul à un adulte.`,
      },
    });
  }
}
const wordMaterials = [
  ["sac", "🎒"],
  ["bol", "🥣"],
  ["mur", "🧱"],
  ["fil", "🧵"],
  ["bus", "🚌"],
  ["lune", "🌙"],
  ["moto", "🏍️"],
  ["vélo", "🚲"],
  ["robe", "👗"],
  ["pile", "🔋"],
  ["tapis", "▰"],
  ["tomate", "🍅"],
];
for (let i = 0; i < wordMaterials.length; i++) {
  const [word, symbol] = wordMaterials[i];
  journey(
    `construire-${i}`,
    "lettres",
    "lecture",
    "La fabrique des mots",
    `Construis le mot ${word}.`,
    {
      kind: "word",
      word,
      symbol,
      target: word,
      demo: `Voici le mot ${word}. Regarde chaque lettre, de gauche à droite. Tu vas le reconstruire avec le modèle.`,
      offline: `Écris ${word} avec des lettres découpées, puis copie-le sur une feuille avec un adulte.`,
    },
  );
  journey(
    `lire-${i}`,
    "lettres",
    "lecture",
    "Le mot et son image",
    `Quel mot va avec cette image ?`,
    {
      kind: "match",
      symbol,
      target: word,
      choices: [0, 1, 2]
        .map((j) => {
          const [label] = wordMaterials[(i + j) % wordMaterials.length];
          return { value: label, label };
        })
        .sort((a, b) => a.value.localeCompare(b.value)),
      demo: "Observe l’image. Lis les trois petits mots, ou demande à un adulte de les lire avec toi.",
      feedback: `C’est ${word}. Regarde à nouveau les lettres de ce mot.`,
      offline: `Dessine ${word} et écris son nom sous le dessin avec un adulte.`,
    },
  );
  journey(
    `tracer-${i}`,
    "lettres",
    "ecriture",
    "Mon petit atelier d’écriture",
    `Suis le mot ${word} avec ton doigt.`,
    {
      kind: "trace",
      word,
      target: word,
      symbol,
      demo: `Observe le mot ${word}. Suis les lettres avec ton doigt, puis essaie sur du papier. Ici, ton geste n’est pas noté.`,
      feedback:
        "Tu as pris le temps de tracer. Sur papier, un adulte peut te montrer le sens de chaque lettre.",
      offline: `Sur une feuille, copie ${word}. Un adulte peut guider le sens du tracé. Le tracé à l’écran n’est pas une évaluation de l’écriture.`,
    },
  );
}
for (const [a, b, c] of [
  ["ma", "mi", "mo"],
  ["la", "li", "lo"],
  ["ra", "ri", "ro"],
  ["pa", "pi", "po"],
  ["ta", "ti", "to"],
  ["sa", "si", "so"],
]) {
  for (const target of [a, b, c])
    journey(
      `syllabe-${target}`,
      "lettres",
      "sons",
      "Le jeu des syllabes",
      `Retrouve la syllabe ${target}.`,
      {
        kind: "match",
        target,
        symbol: "👂",
        choices: [a, b, c].map((value) => ({ value, label: value })),
        demo: `Écoute : ${target}. Deux lettres se lisent ensemble. Retrouve ${target} parmi ces trois syllabes.`,
        feedback: `Ces deux lettres forment ${target}.`,
        offline: `Avec un adulte, cherche un prénom ou un mot qui commence par ${target}.`,
      },
    );
}
const discoveries = [
  [
    "graine",
    "🌱",
    "Une graine a besoin d’eau pour commencer à germer. Verse un peu d’eau, sans la noyer.",
    "Que donne-t-on à la graine pour l’aider à germer ?",
    "De l’eau",
    "💧",
    "Du sable sec",
    "🏜️",
    "Une bille",
    "🔵",
    "Fais germer une lentille sur du coton humide avec un adulte. Observe-la plusieurs jours.",
  ],
  [
    "lumiere",
    "🪴",
    "Une jeune plante verte a besoin de lumière pour grandir.",
    "Où la plante peut-elle recevoir de la lumière ?",
    "Près d’une fenêtre",
    "🪟",
    "Dans un placard fermé",
    "🚪",
    "Dans une boîte fermée",
    "📦",
    "Observe une plante près d’une fenêtre. Dessine ce qui change pendant la semaine.",
  ],
  [
    "racines",
    "🌱",
    "Les racines absorbent l’eau dans le sol. Les feuilles reçoivent la lumière.",
    "Quelle partie de la plante absorbe l’eau dans le sol ?",
    "Les racines",
    "🌱",
    "Les fleurs",
    "🌸",
    "Les fruits",
    "🍎",
    "Observe les racines d’une lentille germée avec un adulte.",
  ],
  [
    "glace",
    "🧊",
    "Un glaçon laissé au chaud fond : la glace devient de l’eau liquide.",
    "Que devient le glaçon quand il fond ?",
    "De l’eau",
    "💧",
    "Une pierre",
    "🪨",
    "Une feuille",
    "🍃",
    "Pose un glaçon dans une assiette avec un adulte. Observe-le avant et après.",
  ],
  [
    "gel",
    "💧",
    "Quand l’eau est assez refroidie dans le congélateur, elle devient de la glace.",
    "Que devient l’eau dans un bac placé au congélateur ?",
    "De la glace",
    "🧊",
    "Du sable",
    "🏜️",
    "Du bois",
    "🪵",
    "Avec un adulte, remplis un petit bac à glaçons et observe le résultat plus tard.",
  ],
  [
    "pierre",
    "🪨",
    "Une petite pierre plongée dans l’eau coule : elle descend au fond.",
    "Où se trouve la pierre après l’avoir plongée dans l’eau ?",
    "Au fond",
    "⬇️",
    "À la surface",
    "⬆️",
    "Dans le ciel",
    "☁️",
    "Avec un adulte, pose une pierre propre dans un saladier d’eau et observe.",
  ],
  [
    "liege",
    "🟤",
    "Un bouchon en liège flotte : il reste à la surface de l’eau.",
    "Où reste le bouchon en liège dans l’eau ?",
    "À la surface",
    "⬆️",
    "Au fond",
    "⬇️",
    "Sous la table",
    "🪑",
    "Avec un adulte, compare une pierre et un bouchon en liège dans un saladier d’eau.",
  ],
  [
    "ouie",
    "👂",
    "Les oreilles nous permettent d’entendre les sons.",
    "Avec quoi entends-tu un oiseau chanter ?",
    "Les oreilles",
    "👂",
    "Les yeux",
    "👀",
    "Le nez",
    "👃",
    "Ferme les yeux près d’un adulte et nomme trois sons autour de toi.",
  ],
  [
    "odorat",
    "🌼",
    "Le nez nous permet de sentir les odeurs.",
    "Avec quoi sens-tu le parfum d’une fleur ?",
    "Le nez",
    "👃",
    "Les oreilles",
    "👂",
    "Les pieds",
    "🦶",
    "Avec un adulte, sens une fleur ou un fruit connu. Ne goûte pas une plante inconnue.",
  ],
  [
    "vue",
    "🌈",
    "Les yeux permettent de voir les formes et les couleurs.",
    "Avec quoi vois-tu les couleurs d’un arc-en-ciel ?",
    "Les yeux",
    "👀",
    "Le nez",
    "👃",
    "Les mains",
    "🖐️",
    "Choisis trois objets puis décris leurs couleurs et leurs formes avec un adulte.",
  ],
  [
    "poule",
    "🐔",
    "La poule est un oiseau. Son corps porte des plumes.",
    "Qu’est-ce qui recouvre le corps de la poule ?",
    "Des plumes",
    "🪶",
    "Des poils",
    "🐈",
    "Des écailles",
    "🐟",
    "Observe des photos de poules et de chats. Décris ce qui recouvre leur corps.",
  ],
  [
    "poisson",
    "🐟",
    "Un poisson utilise ses branchies pour respirer dans l’eau.",
    "Où le poisson respire-t-il avec ses branchies ?",
    "Dans l’eau",
    "🌊",
    "Dans le sable sec",
    "🏜️",
    "Sur une branche",
    "🌳",
    "Observe un poisson sur une vidéo ou dans un aquarium, sans le toucher.",
  ],
  [
    "ombre",
    "🔦",
    "Quand un objet opaque bloque la lumière, une ombre apparaît derrière lui.",
    "Que peut créer ta main devant une lampe ?",
    "Une ombre",
    "✋",
    "De la pluie",
    "🌧️",
    "De la glace",
    "🧊",
    "Avec un adulte, fais une ombre avec ta main et une lampe. Ne regarde pas directement la lumière.",
  ],
  [
    "automne",
    "🍂",
    "En automne, certains arbres perdent leurs feuilles. Tous les arbres ne le font pas.",
    "Que peut-on trouver sous ces arbres en automne ?",
    "Des feuilles tombées",
    "🍂",
    "Des glaçons en été",
    "🧊",
    "Des coquillages dans les branches",
    "🐚",
    "Avec un adulte, observe un arbre dehors et dessine ce que tu vois.",
  ],
  [
    "jour",
    "☀️",
    "Le jour, le Soleil éclaire notre partie de la Terre. Il ne faut jamais le regarder directement.",
    "Quel astre éclaire la Terre pendant le jour ?",
    "Le Soleil",
    "☀️",
    "Une lampe de poche",
    "🔦",
    "Une bougie",
    "🕯️",
    "Observe avec un adulte la lumière dehors le matin et le soir, sans regarder le Soleil.",
  ],
  [
    "hygiene",
    "🧼",
    "Le savon et l’eau aident à nettoyer les mains avant de manger.",
    "Avec quoi se lave-t-on les mains ?",
    "De l’eau et du savon",
    "🧼",
    "Du sable",
    "🏜️",
    "De la peinture",
    "🎨",
    "Lave-toi les mains avec un adulte en frottant aussi entre les doigts.",
  ],
];
for (const [i, d] of discoveries.entries()) {
  const [id, symbol, demo, prompt, target, icon, b, bi, c, ci, offline] = d;
  const choices = [
    { value: target, label: target, symbol: icon },
    { value: b, label: b, symbol: bi },
    { value: c, label: c, symbol: ci },
  ];
  const shift = i % 3;
  journey(
    `decouverte-${id}`,
    "observer",
    "sciences",
    "Mon petit laboratoire",
    prompt,
    {
      kind: "match",
      symbol,
      demo,
      target,
      choices: [...choices.slice(shift), ...choices.slice(0, shift)],
      feedback: demo,
      offline,
    },
  );
}
// Select arithmetic first: adjacent entries differ only by story context.
const calculationKey = (q) => {
  const { initial, change, operation } = q.hands;
  return operation === "plus"
    ? `plus-${Math.min(initial, change)}-${Math.max(initial, change)}`
    : `moins-${initial}-${change}`;
};
function pickCalculations(list, day, count = 3) {
  const groups = new Map();
  for (const q of list) {
    const key = calculationKey(q);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(q);
  }
  const calculations = [...groups.values()];
  const selected = [];
  for (let i = 0; i < count; i++) {
    const start = (day + Math.floor(i * calculations.length / count)) % calculations.length;
    const candidates = Array.from({ length: calculations.length }, (_, j) =>
      calculations[(start + j) % calculations.length]);
    const unused = candidates.filter(group => !selected.some(q => calculationKey(q) === calculationKey(group[0])));
    const group = unused.find(group => selected.every(q =>
      q.hands.initial !== group[0].hands.initial && q.hands.change !== group[0].hands.change)) || unused[0];
    selected.push(group[(day + i) % group.length]);
  }
  return selected.map(q => q.id);
}

// Repair repeated calculations in saved plans without removing completed work.
export function diversifyJourneyPlan(plan, attempts = []) {
  const questions = new Map(foundationQuestions.map(q => [q.id, q]));
  const completed = new Set(attempts.filter(a => a.day === plan.day && a.round === plan.round)
    .flatMap(a => a.questionIds));
  const level = plan.round - 199;
  if (![1, 2, 3].includes(level)) return plan;
  const fresh = createJourneyPlan(plan.day, level);
  const used = new Set(plan.questionIds.filter(id => completed.has(id))
    .map(id => questions.get(id)).filter(q => q?.hands.kind === "story").map(calculationKey));
  const questionIds = plan.questionIds.map(id => {
    const q = questions.get(id);
    if (q?.hands.kind !== "story" || completed.has(id)) return id;
    let chosen = q;
    if (used.has(calculationKey(q))) {
      chosen = [...fresh.questionIds.map(id => questions.get(id)), ...foundationQuestions]
        .find(candidate => candidate?.hands.kind === "story" && candidate.id.startsWith("base-v5-") &&
          candidate.hands.palier === level && candidate.hands.operation === q.hands.operation &&
          !used.has(calculationKey(candidate)));
    }
    used.add(calculationKey(chosen));
    return chosen.id;
  });
  return { ...plan, questionIds };
}

// v6 activities (objectifs CP Lumni) join the bank after every published version.
foundationQuestions.push(...lumniQuestions);

export const JOURNEY_SIZE = 6;
// Six steps per theme. Maths: 2 histoires + dizaines + bataille + train + calcul mental.
// Lettres: son complexe + syllabe + tambour + mot à construire + mot-image + tracé.
// Monde: 4 thèmes Lumni (catégories différentes) + 2 petites expériences.
export function createJourneyPlan(day, level = 1) {
  if (
    ![1, 2, 3].includes(level) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    throw new Error("Séance invalide.");
  const n = Math.floor(Date.parse(day) / 86400000);
  const pick = (list, count, offset = 0) =>
    Array.from(
      { length: count },
      (_, i) => list[(n * count + offset + i) % list.length].id,
    );
  const v = (prefix) => foundationQuestions.filter((q) => q.id.startsWith(prefix));
  const older = [...v("base-v4-"), ...v("base-v5-")];
  const fresh = v("base-v6-");
  const has = (part) => (q) => q.id.includes(part);
  const upTo = (q) => q.hands.palier <= level;
  // Favour the notions of the chosen palier while revisiting earlier ones.
  const focus = (list) => {
    const current = list.filter((q) => q.hands.palier === level);
    return n % 3 === 2 || !current.length ? list.filter(upTo) : current;
  };
  const stories = older.filter(
    (q) => q.hands.kind === "story" && q.id.startsWith("base-v5-") && q.hands.palier === level,
  );
  const plus = stories.filter((q) => q.hands.operation === "plus");
  const minus = stories.filter((q) => q.hands.operation === "moins");
  const mental = fresh.filter(has(n % 2 ? "-double-" : "-complement-"));
  const reading = older.filter((q) => q.hands.theme === "lettres");
  const short = (q) => level > 1 || (q.hands.word || q.hands.target).length <= 4;
  const syllables =
    n % 2
      ? fresh.filter(has("-syllabe1-")).filter(upTo)
      : reading.filter(has("syllabe-"));
  const words = [
    ...reading.filter((q) => q.hands.kind === "word" && short(q)),
    ...fresh.filter(has("-fabrique-")).filter(upTo),
  ];
  const science = older.filter((q) => q.hands.theme === "observer");
  const categories = Object.keys(
    Object.fromEntries(fresh.filter(has("-monde-")).map((q) => [q.hands.category, 1])),
  );
  const world = Array.from({ length: 4 }, (_, i) => {
    const category = categories[(n + i) % categories.length];
    const list = fresh.filter((q) => q.hands.category === category);
    return list[Math.floor(n / categories.length + i) % list.length].id;
  });
  return {
    day,
    round: 199 + level,
    questionIds: [
      ...pickCalculations(plus, n * 37, 1),
      ...pickCalculations(minus, n * 53 + 11, 1),
      ...pick(fresh.filter(has("-dizaines-")).filter((q) => q.hands.palier === level), 1),
      ...pick(focus(fresh.filter(has("-bataille-"))), 1),
      ...pick(focus(fresh.filter(has("-train-"))), 1),
      ...pick(focus(mental), 1),
      ...pick(focus(fresh.filter(has("-son-"))), 1),
      ...pick(syllables, 1),
      ...pick(focus(fresh.filter(has("-taper-"))), 1),
      ...pick(words, 1),
      ...pick(reading.filter((q) => q.id.includes("lire-") && short(q)), 1),
      ...pick(reading.filter((q) => q.hands.kind === "trace" && short(q)), 1),
      ...world,
      ...pick(science, 2),
    ],
  };
}
// A saved plan from before v6 is replaced by today's fresh plan, so the update shows the
// new activities straight away. Finished steps stay in the carnet (attempts keep their IDs).
export const isCurrentJourneyPlan = (plan) =>
  !!plan && plan.questionIds.some((id) => id.startsWith("base-v6-"));
export function todayJourneyPlan(saved, generated) {
  return isCurrentJourneyPlan(saved) ? saved : generated;
}
export function journeyThemePlan(plan, theme) {
  return {
    ...plan,
    questionIds: plan.questionIds.filter(
      (id) =>
        foundationQuestions.find((q) => q.id === id)?.hands.theme === theme,
    ),
  };
}
