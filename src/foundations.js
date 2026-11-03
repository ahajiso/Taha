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
