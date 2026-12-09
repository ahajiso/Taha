// Couche de jeu : mascotte, sons synthétisés, confettis, gemmes et album d'autocollants.
import React, { useMemo } from "react";
import { DAILY_ID } from "./daily.js";
import { journeyThemePlan } from "./foundations.js";

export const ISLANDS = {
  compter: { name: "L’île des Nombres", emoji: "🏝️", gem: "💎", color: "#e7a54b" },
  lettres: { name: "L’île des Sons", emoji: "🎵", gem: "🔷", color: "#6e9fc2" },
  observer: { name: "La forêt du Monde", emoji: "🌳", gem: "💚", color: "#73a873" },
};

/* ---------- Sons (Web Audio : aucun fichier à télécharger) ---------- */
const MUTE_KEY = "taha-sons-coupes";
export const isMuted = () => {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
};
export const setMuted = (value) => {
  try {
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {}
};
let audio;
function tone(ctx, freq, start, length, type = "sine", volume = 0.18) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.05);
}
export function playSound(kind) {
  if (isMuted()) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio ||= new Ctx();
    if (audio.state === "suspended") audio.resume();
    if (kind === "success")
      [523, 659, 784, 1047].forEach((f, i) => tone(audio, f, i * 0.09, 0.25, "triangle"));
    else if (kind === "fanfare")
      [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(audio, f, i * 0.12, 0.3, "triangle", 0.2));
    else if (kind === "oops") [330, 262].forEach((f, i) => tone(audio, f, i * 0.14, 0.22, "sine", 0.12));
    else if (kind === "drum") tone(audio, 110, 0, 0.18, "sine", 0.35);
    else tone(audio, 880, 0, 0.07, "sine", 0.08);
  } catch {}
}

/* ---------- Voix ---------- */
export function say(text, rate = 0.8) {
  if (!text || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "fr-FR";
  u.rate = rate;
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang?.toLowerCase().startsWith("fr"));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}

/* ---------- Mascotte ---------- */
const CHEERS = [
  "Bravo, explorateur !",
  "Super ! Tu as trouvé !",
  "Génial, une gemme de plus !",
  "Quelle belle découverte !",
  "Tu deviens très fort !",
];
const RETRY = [
  "Presque ! On regarde encore ?",
  "Pas encore… Essaie une autre idée !",
  "Ce n’est pas grave de se tromper. On réessaie ?",
];
export const cheer = (seed = 0) => CHEERS[Math.abs(seed) % CHEERS.length];
export const retry = (seed = 0) => RETRY[Math.abs(seed) % RETRY.length];
export function Mascot({ message, mood = "calm", small = false }) {
  return (
    <div className={`mascot mascot-${mood} ${small ? "mascot-small" : ""}`}>
      <span className="mascot-owl" aria-hidden="true">
        🦉
      </span>
      {message && (
        <p className="mascot-bubble">
          {message}
        </p>
      )}
    </div>
  );
}

/* ---------- Confettis ---------- */
const CONFETTI_COLORS = ["#df796f", "#e7bd60", "#6e9fc2", "#73a873", "#b58ad6"];
export function Confetti({ seed = 1, count = 28 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = ((seed * 9301 + i * 49297) % 233280) / 233280;
        return {
          left: `${(i * 37 + r * 30) % 100}%`,
          delay: `${(r * 0.5).toFixed(2)}s`,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rotate: `${Math.round(r * 360)}deg`,
        };
      }),
    [seed, count],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{
            left: p.left,
            animationDelay: p.delay,
            background: p.color,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Gemmes et album ---------- */
export function completedToday(attempts, day) {
  return new Set(
    attempts
      .filter((a) => a.missionId === DAILY_ID && a.day === day && a.questionIds.length === 1)
      .map((a) => a.questionIds[0]),
  );
}
const STICKERS = ["🦊", "🐢", "🦄", "🐙", "🦁", "🐧", "🦋", "🐳", "🦕", "🐝", "🦜", "🐼", "🦔", "🐞", "🦒", "🐬"];
const hash = (t) => [...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 3);
// Un autocollant par parcours de six étapes terminé (un même jour).
export function earnedStickers(progress) {
  const done = new Map();
  for (const a of progress.attempts)
    if (a.missionId === DAILY_ID && a.round >= 200 && a.questionIds.length === 1) {
      const key = `${a.day}:${a.round}`;
      if (!done.has(key)) done.set(key, new Set());
      done.get(key).add(a.questionIds[0]);
    }
  const stickers = [];
  for (const plan of progress.dailyPlans || []) {
    if (plan.round < 200 || plan.questionIds.length !== 18) continue;
    const ids = done.get(`${plan.day}:${plan.round}`);
    if (!ids) continue;
    for (const theme of Object.keys(ISLANDS)) {
      const steps = journeyThemePlan(plan, theme).questionIds;
      if (steps.length && steps.every((id) => ids.has(id)))
        stickers.push({
          day: plan.day,
          theme,
          emoji: STICKERS[hash(`${plan.day}${theme}`) % STICKERS.length],
        });
    }
  }
  return stickers.sort((a, b) => a.day.localeCompare(b.day));
}
export function Gems({ total = 6, filled = 0, gem = "💎" }) {
  return (
    <span className="gems" aria-label={`${filled} gemmes sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < filled ? "gem-on" : "gem-off"} aria-hidden="true">
          {i < filled ? gem : "◇"}
        </i>
      ))}
    </span>
  );
}
