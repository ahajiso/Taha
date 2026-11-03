// Version 2 content is appended to the bank. Never rewrite historical v1 IDs.
export const workshopQuestions = [];
function item(
  id,
  skill,
  subject,
  level,
  prompt,
  correct,
  explanation,
  extra = {},
) {
  if (["choice", "science"].includes(extra.mode)) {
    const opts = extra.options;
    const shift =
      [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % opts.length;
    extra = {
      ...extra,
      options: [...opts.slice(shift), ...opts.slice(0, shift)],
      answer: (extra.answer - shift + opts.length) % opts.length,
    };
  }
  workshopQuestions.push({
    id: `${id}-v2`,
    skill,
    subject,
    level,
    prompt,
    options: [String(correct), "Je cherche encore", "À revoir"],
    answer: 0,
    explanation,
    ...extra,
  });
}
const contexts = [
  {
    symbol: "🍎",
    name: "pommes",
    place: "Dans le panier",
    actor: "Lila",
    gift: "ajoute",
    remove: "mange",
  },
  {
    symbol: "🐟",
    name: "poissons",
    place: "Dans la mare",
    actor: "Renard",
    gift: "voit arriver",
    remove: "voit partir",
  },
  {
    symbol: "🌷",
    name: "fleurs",
    place: "Dans le jardin",
    actor: "Taha",
    gift: "plante",
    remove: "cueille",
  },
  {
    symbol: "🎈",
    name: "ballons",
    place: "À la fête",
    actor: "Malo",
    gift: "apporte",
    remove: "offre",
  },
];
for (const [c, ctx] of contexts.entries())
  for (let a = 2; a <= 8; a++)
    for (let b = 1; b <= 3; b++) {
      const total = a + b,
        level = total <= 6 ? 1 : total <= 9 ? 2 : 3;
      item(
        `story-add-${c}-${a}-${b}`,
        "problemes",
        "maths",
        level,
        `${ctx.place}, il y a ${a} ${ctx.name}. ${ctx.actor} en ${ctx.gift} ${b}. Combien y en a-t-il maintenant ?`,
        total,
        `Il y en avait ${a}. On en ajoute ${b}, donc ${a} + ${b} = ${total}. Il y a maintenant ${total} ${ctx.name}.`,
        {
          mode: "input",
          inputKind: "number",
          art: { type: "addition", a, b, symbol: ctx.symbol },
          hint: "On en ajoute : le groupe devient plus grand.",
        },
      );
      item(
        `story-take-${c}-${a}-${b}`,
        "problemes",
        "maths",
        level,
        `${ctx.place}, il y a ${total} ${ctx.name}. ${ctx.actor} en ${ctx.remove} ${b}. Combien en reste-t-il ?`,
        a,
        `On part de ${total} et on en enlève ${b}. ${total} − ${b} = ${a}. Il reste ${a} ${ctx.name}.`,
        {
          mode: "input",
          inputKind: "number",
          art: { type: "subtraction", a: total, b, symbol: ctx.symbol },
          hint: "On en enlève : cherche ce qui reste.",
        },
      );
    }
for (let each = 1; each <= 5; each++)
  for (const baskets of [2, 3]) {
    item(
      `share-${baskets}-${each}`,
      "problemes",
      "maths",
      each <= 2 ? 1 : 2,
      `Partage ${each * baskets} cerises entre ${baskets} amis. Chacun doit en avoir autant. Combien de cerises reçoit chaque ami ?`,
      each,
      `${each * baskets} cerises partagées en ${baskets} groupes égaux font ${each} cerise${each > 1 ? "s" : ""} par ami.`,
      {
        mode: "input",
        inputKind: "number",
        art: { type: "sharing", count: each * baskets, baskets, symbol: "🍒" },
        hint: "Distribue une cerise à chaque ami, puis recommence jusqu’à ce qu’il n’en reste plus.",
      },
    );
  }
for (let have = 2; have <= 8; have++)
  for (let extra = 1; extra <= 4; extra++)
    item(
      `missing-${have}-${extra}`,
      "problemes",
      "maths",
      have + extra <= 7 ? 1 : 2,
      `Taha veut construire une tour de ${have + extra} cubes. Il a déjà ${have} cubes. Combien de cubes lui manque-t-il ?`,
      extra,
      `Pour aller de ${have} à ${have + extra}, il faut ajouter ${extra}. ${have} + ${extra} = ${have + extra}.`,
      {
        mode: "input",
        inputKind: "number",
        art: { type: "numbers", values: [have, "?", have + extra] },
        hint: "Compte en avançant depuis les cubes déjà présents jusqu’au nombre voulu.",
      },
    );
for (const cost of [3, 4, 5, 6, 7])
  item(
    `shop-${cost}`,
    "problemes",
    "maths",
    2,
    `Tu as 10 pièces de 1 euro. Un livre coûte ${cost} euros. Combien te reste-t-il après l’achat ?`,
    10 - cost,
    `Tu dépenses ${cost} euros sur tes 10 euros. 10 − ${cost} = ${10 - cost}. Il reste ${10 - cost} euros.`,
    {
      mode: "input",
      inputKind: "number",
      art: { type: "subtraction", a: 10, b: cost, symbol: "🪙" },
      hint: "Pour payer, enlève autant de pièces que le prix du livre.",
    },
  );
const sentences = [
  ["Le chat dort.", "🐈", "Le chat fait la sieste."],
  ["Le lapin saute.", "🐇", "Le lapin bondit."],
  ["Le robot danse.", "🤖", "Le robot fait la fête."],
  ["La lune brille.", "🌙", "La lune éclaire la nuit."],
  ["Le renard court.", "🦊", "Le renard se dépêche."],
  ["La poule picore.", "🐔", "La poule cherche des graines."],
  ["Le poisson nage.", "🐟", "Le poisson se déplace dans l’eau."],
  ["Le soleil brille.", "☀️", "Le soleil éclaire le jardin."],
  ["La tortue avance.", "🐢", "La tortue se déplace doucement."],
  ["Le chien joue.", "🐕", "Le chien s’amuse."],
  ["Lila lit un livre.", "📖", "Lila découvre une histoire."],
  ["Taha plante une fleur.", "🌷", "Taha jardine."],
  ["Malo porte un sac.", "🎒", "Malo emporte ses affaires."],
  ["Nina mange une pomme.", "🍎", "Nina prend son goûter."],
  ["Lina regarde la lune.", "🌙", "Lina observe le ciel."],
  ["Sami dessine un chat.", "🖍️", "Sami utilise ses crayons."],
];
for (const [i, [sentence, symbol, scene]] of sentences.entries()) {
  const words = sentence.split(" "),
    scrambled = [...words.slice(1), words[0]].reverse();
  item(
    `sentence-order-${i}`,
    "lecture-jeu",
    "francais",
    words.length <= 3 ? 1 : 2,
    "Touche les mots pour reconstruire la phrase.",
    sentence,
    `On lit : « ${sentence} » La phrase commence par une majuscule et se termine par un point.`,
    {
      mode: "order",
      words: scrambled,
      art: { type: "story", symbol, value: scene },
      hint: "Cherche d’abord le mot qui commence par une majuscule. Le point se place à la fin.",
    },
  );
}
const stories = [
  [
    "🐇",
    "Le lapin de Lila",
    "Lila cherche son lapin. Elle regarde sous la table. Le lapin est dans le jardin.",
    "Où est le lapin ?",
    ["Dans le jardin", "Sous la table", "Dans la cuisine"],
    0,
    "La dernière phrase indique que le lapin est dans le jardin.",
  ],
  [
    "⛵",
    "Le petit bateau",
    "Malo pose un bateau en papier sur l’eau. Le vent souffle. Le bateau avance.",
    "Qu’est-ce qui fait avancer le bateau ?",
    ["Le vent", "Une voiture", "Un chat"],
    0,
    "Le vent pousse la voile du petit bateau.",
  ],
  [
    "🧺",
    "Le pique-nique",
    "Nina prépare un pique-nique. Elle prend du pain, une pomme et de l’eau. Puis elle rejoint ses amis au parc.",
    "Pourquoi Nina prépare-t-elle son panier ?",
    ["Pour un pique-nique", "Pour dormir", "Pour prendre un bain"],
    0,
    "Nina emporte un repas pour le manger au parc.",
  ],
  [
    "🦊",
    "Le cadeau de Renard",
    "Renard veut faire plaisir à son amie. Il dessine une fleur, puis lui offre son dessin. Son amie sourit.",
    "Comment se sent probablement son amie ?",
    ["Contente", "Fâchée", "Effrayée"],
    0,
    "Elle sourit après avoir reçu le cadeau : elle semble contente.",
  ],
  [
    "🌧️",
    "La promenade",
    "Taha met ses bottes et prend son parapluie. Dehors, des gouttes tombent sur le chemin.",
    "Quel temps fait-il ?",
    ["Il pleut", "Il neige", "Il fait très sec"],
    0,
    "Les gouttes et le parapluie nous indiquent qu’il pleut.",
  ],
  [
    "🔦",
    "La cabane",
    "Lina entre dans sa cabane. Il fait sombre. Elle allume une lampe pour lire son livre.",
    "Pourquoi Lina allume-t-elle la lampe ?",
    ["Pour mieux voir", "Pour faire pousser un arbre", "Pour fermer la porte"],
    0,
    "La lampe apporte de la lumière pour lire.",
  ],
  [
    "🐦",
    "Le nid",
    "Un oiseau apporte des brindilles dans un arbre. Il les rassemble pour fabriquer son nid.",
    "Que prépare l’oiseau ?",
    ["Son nid", "Un gâteau", "Une piscine"],
    0,
    "Il rassemble des brindilles pour construire son nid.",
  ],
  [
    "🎂",
    "La surprise",
    "Sami ferme les yeux. Ses amis arrivent avec un gâteau. Ils chantent tous « Joyeux anniversaire ! ».",
    "Quelle fête les amis célèbrent-ils ?",
    ["Un anniversaire", "La rentrée", "Une course"],
    0,
    "Le gâteau et la chanson annoncent une fête d’anniversaire.",
  ],
];
for (const [
  i,
  [symbol, title, text, prompt, options, answer, explanation],
] of stories.entries())
  item(
    `story-read-${i}`,
    "lecture-jeu",
    "francais",
    i < 4 ? 1 : 2,
    prompt,
    options[answer],
    explanation,
    {
      mode: "choice",
      options,
      answer,
      lesson: { title, text },
      art: { type: "picture", symbol },
    },
  );
for (const [i, [word, symbol]] of [
  ["chat", "🐈"],
  ["lapin", "🐇"],
  ["lune", "🌙"],
  ["robot", "🤖"],
  ["moto", "🛵"],
  ["vélo", "🚲"],
  ["poule", "🐔"],
  ["sapin", "🌲"],
  ["soleil", "☀️"],
  ["renard", "🦊"],
  ["salade", "🥬"],
  ["tomate", "🍅"],
].entries()) {
  item(
    `copy-${i}`,
    "ecriture",
    "francais",
    1,
    "Observe le modèle, puis écris le mot.",
    word,
    `Le mot s’écrit « ${word} ». Regarde les lettres dans l’ordre, puis relis ton mot.`,
    {
      mode: "input",
      inputKind: "word",
      model: word,
      art: { type: "picture", symbol },
      hint: "Tu peux copier une lettre à la fois. Prends le temps de relire le mot.",
    },
  );
  item(
    `spell-${i}`,
    "ecriture",
    "francais",
    2,
    "Écris le mot qui correspond à l’image.",
    word,
    `On écrit « ${word} ». Compare ta réponse au modèle, lettre par lettre.`,
    {
      mode: "input",
      inputKind: "word",
      art: { type: "picture", symbol },
      hint: `Le mot commence par « ${word[0]} ». Tu peux dire le mot tout doucement.`,
    },
  );
}
for (const [i, [symbol, prompt, starter]] of [
  [
    "🦊",
    "Imagine ce que Renard découvre dans sa forêt. Écris une petite phrase.",
    "Renard trouve…",
  ],
  [
    "🚀",
    "Tu pars dans l’espace. Qu’est-ce que tu vois ? Écris une phrase.",
    "Je vois…",
  ],
  ["🐉", "Invente un nom et un pouvoir pour ce petit dragon.", "Mon dragon…"],
  [
    "🏝️",
    "Tu arrives sur une île. Imagine ce qu’il y a sur cette île.",
    "Sur mon île…",
  ],
  ["🤖", "Invente une chose amusante que fait ce robot.", "Le robot…"],
  [
    "🌈",
    "Imagine ce qui se cache au bout de l’arc-en-ciel.",
    "Au bout de l’arc-en-ciel…",
  ],
  [
    "🎒",
    "Dans ton sac magique, il y a un objet incroyable. Lequel ?",
    "Dans mon sac…",
  ],
  ["🐈", "Ce chat peut parler ! Que dit-il ?", "Le chat dit…"],
  ["🏠", "Imagine une maison extraordinaire. Comment est-elle ?", "Ma maison…"],
  [
    "🌳",
    "Cet arbre donne des cadeaux. Que trouves-tu sur ses branches ?",
    "Dans l’arbre…",
  ],
  ["🦋", "Raconte où va ce papillon.", "Le papillon va…"],
  [
    "⛵",
    "Choisis une destination pour ton bateau et raconte son départ.",
    "Mon bateau…",
  ],
].entries())
  item(
    `imagine-${i}`,
    "ecriture",
    "francais",
    1,
    prompt,
    "Phrase proposée",
    "Il n’y a pas une seule bonne histoire. Lis ta phrase à un adulte : cherchez ensemble la majuscule, les espaces et le point.",
    {
      mode: "creative",
      starter,
      art: { type: "picture", symbol },
      hint: "Une toute petite phrase suffit. Tu peux demander à un adulte d’écrire les mots que tu lui dictes.",
    },
  );
const labs = [
  {
    id: "shadow",
    title: "Comment se forme une ombre ?",
    text: "Une ombre apparaît quand un objet bloque la lumière. Dans notre scène sombre, seule la lampe éclaire. Allume-la, puis éteins-la pour observer.",
    lab: "shadow",
    prompt:
      "Pourquoi l’ombre de l’arbre apparaît-elle quand la lampe éclaire ?",
    options: [
      "L’arbre bloque une partie de la lumière",
      "L’arbre devient noir",
      "La lampe fabrique un autre arbre",
    ],
    answer: 0,
    explanation:
      "La lumière ne traverse pas l’arbre. Derrière lui, la zone moins éclairée forme une ombre.",
  },
  {
    id: "float",
    title: "Flotter ou couler",
    text: "Tous les objets ne se comportent pas de la même façon dans l’eau. Observe un petit bouchon de liège puis un caillou. Cette illustration représente ce que l’on peut observer.",
    lab: "float",
    prompt: "Quel objet reste à la surface de l’eau dans notre expérience ?",
    options: ["Le bouchon de liège", "Le caillou", "Les deux objets"],
    answer: 0,
    explanation:
      "Le bouchon de liège flotte à la surface. Le caillou coule au fond. La matière et la forme d’un objet peuvent changer son comportement.",
  },
  {
    id: "magnet",
    title: "Le secret de l’aimant",
    text: "Un aimant attire certains objets contenant du fer, mais pas tous les matériaux. Essaie avec un trombone en acier puis un cube en plastique.",
    lab: "magnet",
    prompt: "Quel objet est attiré par l’aimant ?",
    options: [
      "Le trombone en acier",
      "Le cube en plastique",
      "Tous les objets",
    ],
    answer: 0,
    explanation:
      "Le trombone en acier contient du fer : il est attiré. Le cube en plastique n’est pas attiré par l’aimant.",
  },
  {
    id: "ice",
    title: "L’eau change de forme",
    text: "Un glaçon est de l’eau à l’état solide. Dans une pièce assez chaude, il fond et devient de l’eau liquide. Observe notre illustration après un temps suffisant.",
    lab: "ice",
    prompt: "Que devient le glaçon lorsqu’il fond ?",
    options: ["De l’eau liquide", "Du sable", "Du verre"],
    answer: 0,
    explanation:
      "En fondant, la glace devient de l’eau liquide. La matière reste de l’eau : c’est son état qui change.",
  },
  {
    id: "plant",
    title: "De l’eau pour la plante",
    text: "Une plante a besoin d’eau pour vivre. Compare deux plantes, placées dans les mêmes conditions de lumière : l’une est arrosée, l’autre ne reçoit pas d’eau. L’image montre leur état après plusieurs jours.",
    lab: "plant",
    prompt: "Pourquoi la plante qui ne reçoit pas d’eau se fane-t-elle ?",
    options: [
      "Elle manque d’eau",
      "Elle a trop de feuilles",
      "Elle veut dormir dans un lit",
    ],
    answer: 0,
    explanation:
      "Les racines absorbent l’eau dont la plante a besoin. Sans eau pendant longtemps, elle se fane. Les besoins dépendent aussi de la plante.",
  },
  {
    id: "wind",
    title: "L’air peut pousser",
    text: "On ne voit pas l’air, mais on peut observer ses effets. Un courant d’air fait bouger une manche à air. Active le vent puis arrête-le pour comparer.",
    lab: "wind",
    prompt: "Qu’est-ce qui fait bouger la manche à air ?",
    options: ["L’air en mouvement", "Sa couleur", "La nuit"],
    answer: 0,
    explanation:
      "Le vent est de l’air en mouvement. Il pousse la manche à air et nous permet d’observer sa présence.",
  },
];
for (const lab of labs)
  for (let variant = 0; variant < 2; variant++) {
    const alternatives = {
      shadow: [
        "Sans lampe allumée dans notre scène, que vois-tu ?",
        [
          "Pas d’ombre produite par cette lampe",
          "Une deuxième lampe",
          "De la neige",
        ],
        0,
        "Quand la seule lampe est éteinte, elle ne produit plus de lumière : il n’y a plus d’ombre due à cette lampe.",
      ],
      float: [
        "Où se retrouve le caillou dans l’eau ?",
        ["Au fond", "Au-dessus de l’eau", "Dans le ciel"],
        0,
        "Le caillou coule et se retrouve au fond du récipient.",
      ],
      magnet: [
        "Quel objet n’est pas attiré par notre aimant ?",
        [
          "Le cube en plastique",
          "Le trombone en acier",
          "Les deux objets en même temps",
        ],
        0,
        "Le plastique n’est pas attiré par notre aimant.",
      ],
      ice: [
        "Avant de fondre, dans quel état est le glaçon ?",
        ["Solide", "Liquide", "En papier"],
        0,
        "La glace est de l’eau à l’état solide.",
      ],
      plant: [
        "Quelle plante reçoit ce qui lui manque pour ne pas se faner ?",
        ["La plante arrosée", "La plante sans eau", "Aucune des deux"],
        0,
        "À lumière identique, la plante arrosée reçoit l’eau nécessaire à sa vie.",
      ],
      wind: [
        "Quand on arrête le vent de notre illustration, que fait la manche à air ?",
        [
          "Elle retombe",
          "Elle se transforme en arbre",
          "Elle devient un aimant",
        ],
        0,
        "Sans courant d’air pour la pousser, la manche à air retombe.",
      ],
    };
    const [prompt, options, answer, explanation] = variant
      ? alternatives[lab.id]
      : [lab.prompt, lab.options, lab.answer, lab.explanation];
    item(
      `science-${lab.id}-${variant}`,
      "sciences",
      "monde",
      1,
      prompt,
      options[answer],
      explanation,
      {
        mode: "science",
        options,
        answer,
        lesson: { title: lab.title, text: lab.text, lab: lab.lab },
        art: { type: "picture", symbol: "🔬" },
      },
    );
  }
