// Les prénoms choisis dans l'espace parent remplacent ceux des textes d'origine (Taha, Enzo, Idriss).
// Les questions gardent leurs identifiants et leurs réponses : seul le texte montré ou lu change.
import { createContext, useContext } from "react";
import { FRIENDS } from "./aventures.js";

export const MAX_NAME = 20;
const defaults = FRIENDS.map((name) => ({ name, feminine: false }));
/** L'enfant puis ses deux copains, d'après le carnet. */
export const peopleOf = (progress) => [
  { name: progress.name, feminine: !!progress.feminine },
  ...(progress.friends || defaults.slice(1)),
];
const key = (name) => name.trim().normalize("NFC").toLocaleLowerCase("fr");
export const sameNames = (people) => new Set(people.map((p) => key(p.name))).size < people.length;

const PeopleContext = createContext(defaults);
export const PeopleProvider = PeopleContext.Provider;
export const usePeople = () => useContext(PeopleContext);
export const personFor = (people, original) => people[Math.max(0, FRIENDS.indexOf(original))];

const VOWEL = /^(?:[aeiouœæ]|y(?![aeiou]))/i;
const elides = (name) => VOWEL.test(name.normalize("NFD"));
// Un prénom d'origine (« En·zo » dans les phrases à lire) avec son « de » ou « que », ou bien un « il ».
const TOKEN = /(?<![\p{L}·])(?:(d[’']|de |[Qq]u[’']|[Qq]ue )?(Ta·?ha|En·?zo|I·?driss)|([Ii])l)(?![\p{L}·])/gu;
// « il pleut », « il en reste », « combien lui manque-t-il » ne parlent de personne.
const NOBODY_BEFORE = /(?:reste|manque|avait|fait|faut)-(?:t-)?$/;
const NOBODY_AFTER = /^ (?:y |en reste|reste|manque|faut|fait|pleut|neige)/;

// Ces textes n'ont pas d'enregistrement : voix.js les confie directement à la voix de l'appareil.
const renamed = new Set();
export const isRenamed = (text) => renamed.has(text);

export function withNames(text, people) {
  if (typeof text !== "string") return text;
  let last = null;
  const named = [];
  let result = text.replace(TOKEN, (match, link = "", original, i, offset) => {
    if (i) {
      const nobody = NOBODY_BEFORE.test(text.slice(0, offset)) || NOBODY_AFTER.test(text.slice(offset + 2));
      return last?.feminine && !nobody ? (i === "I" ? "Elle" : "elle") : match;
    }
    const plain = original.replace("·", "");
    last = personFor(people, plain);
    named.push(last);
    if (last.name === plain) return match;
    if (!link) return last.name;
    const start = link.replace(/(?:[’']|e )$/, "");
    return `${start}${elides(last.name) ? "’" : "e "}${last.name}`;
  });
  if (last?.feminine) result = result.replace("est épaté !", "est épatée !");
  if (named.length > 1 && named.every((p) => p.feminine) && result.includes("se partagent"))
    result = result.replace("Chacun ", "Chacune ").replace("a chacun ?", "a chacune ?");
  // Les encouragements s'adressent à l'enfant.
  if (people[0].feminine) result = result.replace("Bravo, explorateur !", "Bravo, exploratrice !").replace("très fort !", "très forte !");
  if (result !== text) renamed.add(result);
  return result;
}

const HANDS_TEXTS = ["title", "sayPrompt", "demo", "feedback", "sayFeedback", "offline", "sentence", "saySentence"];
export function questionWithNames(q, people) {
  // Remettre une phrase dans l'ordre : ses mots sont la réponse enregistrée, ils restent tels quels.
  if (q.mode === "order") return q;
  const change = (value) => (Array.isArray(value) ? value.map(change) : withNames(value, people));
  const pick = (source, keys) => Object.fromEntries(keys.filter((k) => source[k] !== undefined).map((k) => [k, change(source[k])]));
  return {
    ...q,
    ...pick(q, ["prompt", "explanation"]),
    ...(typeof q.art?.value === "string" ? { art: { ...q.art, value: change(q.art.value) } } : {}),
    ...(q.hands ? { hands: { ...q.hands, ...pick(q.hands, HANDS_TEXTS) } } : {}),
  };
}
