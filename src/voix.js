// La voix de l'appli : des phrases enregistrées à l'avance (public/voix), et la voix du
// navigateur en secours pour les textes qui n'ont pas d'enregistrement.
export function voiceFile(text) {
  // Deux FNV-1a : assez pour nommer quelques milliers de fichiers sans collision (vérifié par les tests).
  let a = 2166136261, b = 5381;
  for (const c of String(text).normalize("NFC")) {
    const code = c.codePointAt(0);
    a = Math.imul(a ^ code, 16777619) >>> 0;
    b = (Math.imul(b, 33) ^ code) >>> 0;
  }
  return `${a.toString(16).padStart(8, "0")}${b.toString(16).padStart(8, "0")}`;
}
// « syl:mou » désigne la syllabe seule ; la voix de secours n'en lit que le texte.
const bare = (text) => text.replace(/^syl:/, "");
let player, turn = 0, finish;
const audio = () => (player ||= new Audio());
/** À appeler pendant un toucher : iOS n'autorise le son qu'après un geste. */
export function unlockVoice() {
  try {
    if (player) return;
    audio().src = "/voix/silence.mp3";
    audio().play().catch(() => {});
  } catch {}
}
export function hush() {
  turn++;
  player?.pause();
  window.speechSynthesis?.cancel();
  finish?.();
}
function playFile(text) {
  return new Promise((resolve, reject) => {
    const el = audio();
    finish = resolve;
    el.onended = resolve;
    const mine = turn;
    const attempt = (url, failed) => {
      let over = false;
      const fail = (error) => {
        if (over) return;
        over = true;
        if (mine === turn) failed(error);
        else resolve();
      };
      el.onerror = fail;
      el.src = url;
      el.play().catch(fail);
    };
    const url = `/voix/${voiceFile(text)}.mp3`;
    // Second essai sans passer par la copie hors ligne, avant la voix de secours.
    attempt(url, navigator.serviceWorker?.controller ? () => attempt(`${url}?direct`, reject) : reject);
  });
}
const PREFERRED = /amélie|amelie|audrey|aurélie|aurelie|thomas|marie|google|natural|premium|enhanced|siri/i;
function readAloud(text) {
  return new Promise((resolve) => {
    if (!window.speechSynthesis) return resolve();
    finish = resolve;
    const u = new SpeechSynthesisUtterance(bare(text));
    u.lang = "fr-FR";
    u.rate = 0.85;
    const voices = window.speechSynthesis.getVoices().filter((v) => /^fr[-_]?(fr)?$/i.test(v.lang || ""));
    const voice = voices.find((v) => PREFERRED.test(v.name)) || voices[0];
    if (voice) u.voice = voice;
    u.onend = u.onerror = resolve;
    window.speechSynthesis.speak(u);
    // Certains navigateurs n'annoncent jamais la fin.
    setTimeout(resolve, 1500 + bare(text).length * 110);
  });
}
/** Dit un texte ou une suite de textes. La promesse se termine quand la voix se tait. */
export async function say(texts) {
  hush();
  const mine = turn;
  for (const text of [texts].flat().filter(Boolean)) {
    if (mine !== turn) return;
    try {
      await playFile(text);
    } catch {
      if (mine === turn) await readAloud(text);
    }
  }
}
// Les encouragements, dits et affichés.
export const CHEERS = [
  "Bravo, explorateur !", "Super ! Tu as trouvé !", "Génial, une brique de plus !", "Quelle belle découverte !", "Tu deviens très fort !",
  "Enzo te tape dans la main !", "Idriss est épaté !", "Oui ! C’est exactement ça !",
];
export const RETRY = ["Presque ! On regarde encore ?", "Pas encore. Essaie une autre idée !", "Ce n’est pas grave de se tromper. On réessaie ?"];
export const ISLAND_DONE = "Île explorée ! Ta construction avance !";
/** La question, puis ce qu'il faut entendre pour y répondre. */
export const readQuestion = (q) => [q.hands.sayPrompt || q.prompt, q.hands.say, q.hands.sayMore];
/** Tous les textes qu'une activité peut dire. */
export function voiceTexts(q) {
  const h = q.hands;
  return [
    h.sayPrompt || q.prompt, h.say, h.sayMore, h.demo, h.saySentence, ...[h.sayFeedback].flat(),
    ...(h.choices || []).map((c) => c.say || (h.category || !h.format ? c.label : null)),
    ...(h.kind === "bricks" && h.format === "briques" ? h.bricks.map((b) => `syl:${b}`) : []),
    ...(h.written || []).map((b) => `syl:${b}`),
    ...(h.kind === "paint" ? h.paints : []),
  ].filter(Boolean);
}
export const syllable = (s) => `syl:${s}`;
