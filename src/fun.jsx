// Couche de jeu : mascotte, sons synthétisés, confettis, gemmes et album d'autocollants.
import React, { useMemo } from "react";
import { DAILY_ID } from "./daily.js";
import { CHEERS, RETRY } from "./voix.js";
import { journeyThemePlan } from "./foundations.js";

export const ISLANDS = {
  compter: { name: "L’île des Nombres", emoji: "🏝️", gem: "💎", color: "#e7a54b" },
  lettres: { name: "L’île des Sons", emoji: "🎵", gem: "🔷", color: "#6e9fc2" },
  observer: { name: "La forêt du Monde", emoji: "🌳", gem: "💚", color: "#73a873" },
  couleurs: { name: "L’atelier des Couleurs", emoji: "🎨", gem: "🧡", color: "#b58ad6" },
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
    else if (kind === "spin") Array.from({ length: 14 }, (_, i) => tone(audio, 260 + i * 35, i * 0.15, 0.1, "triangle", 0.06));
    else if (kind === "drum") tone(audio, 110, 0, 0.18, "sine", 0.35);
    else tone(audio, 880, 0, 0.07, "sine", 0.08);
  } catch {}
}

export const cheer = (seed = 0) => CHEERS[Math.abs(seed) % CHEERS.length];
export const retry = (seed = 0) => RETRY[Math.abs(seed) % RETRY.length];

/* ---------- Les copains, en petits personnages de briques ---------- */
const OUTFITS = { Taha: ["#3f9d55", "#2c7a40"], Enzo: ["#d8463c", "#a93029"], Idriss: ["#2f7fd0", "#205f9f"] };
export function Buddy({ name = "Taha", message, mood = "calm", small = false, caption = false }) {
  const [main, dark] = OUTFITS[name] || OUTFITS.Taha;
  return (
    <div className={`mascot mascot-${mood} ${small ? "mascot-small" : ""}`}>
      <span className="buddy">
        <svg viewBox="0 0 80 110" role="img" aria-label={name}>
          <rect x="20" y="82" width="18" height="24" rx="3" fill={dark} />
          <rect x="42" y="82" width="18" height="24" rx="3" fill={dark} />
          <path d="M24 50h32l8 34H16z" fill={main} />
          <circle cx="12" cy="76" r="6" fill="#ffd23f" />
          <circle cx="68" cy="76" r="6" fill="#ffd23f" />
          <path d="M22 54 12 72M58 54l10 18" stroke={main} strokeWidth="9" strokeLinecap="round" />
          <text x="40" y="75" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">{name[0]}</text>
          <rect x="22" y="16" width="36" height="34" rx="9" fill="#ffd23f" />
          <path d="M20 24q0-14 20-14t20 14z" fill={dark} />
          <rect x="54" y="20" width="16" height="5" rx="2.5" fill={dark} />
          <rect x="33" y="5" width="14" height="7" rx="2" fill={main} />
          <circle cx="33" cy="32" r="3" fill="#3b2f10" />
          <circle cx="47" cy="32" r="3" fill="#3b2f10" />
          <path d={mood === "happy" ? "M31 38q9 11 18 0z" : "M32 39q8 6 16 0"} fill={mood === "happy" ? "#8d2f22" : "none"} stroke="#3b2f10" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        {caption && <small>{name}</small>}
      </span>
      {message && <p className="mascot-bubble">{message}</p>}
    </div>
  );
}

/* ---------- La construction du jour : une mosaïque de briques ---------- */
const BRICKS = { r: "#d8463c", b: "#2f7fd0", j: "#f2b921", v: "#3f9d55", g: "#9aa3ad", n: "#39404a", o: "#ef8330", w: "#f4f4f0" };
const MODELS = [
  ["une fusée", "...rr...", "..rwwr..", "..wbbw..", "..wbbw..", "..wwww..", ".rwwwwr.", "rrwwwwrr", "..ojjo.."],
  ["un château", "g.g..g.g", "ggg..ggg", "gbg..gbg", "gggggggg", "ggjggjgg", "gggnnggg", "gggnnggg", "vvvvvvvv"],
  ["un robot", "...jj...", ".bbbbbb.", ".bwbbwb.", ".bbrrbb.", "..gggg..", "bbbbbbbb", "b.bbbb.b", "..n..n.."],
  ["un dinosaure", ".....vvv", ".....vnv", ".....vvv", "v...vvo.", "vv.vvvo.", ".vvvvvo.", "..vvvv..", "..v..v.."],
  ["une voiture", "........", "..rrrr..", ".rbbrbr.", ".rbbrbr.", "rrrrrrrr", "jrrrrrrj", ".nn..nn.", ".nn..nn."],
];
export function Construction({ day, filled }) {
  const [name, ...rows] = MODELS[Math.floor(Date.parse(day) / 86400000) % MODELS.length];
  const cells = rows.flatMap((row, y) => [...row].map((c, x) => ({ c, x, y }))).filter((cell) => cell.c !== ".");
  // On construit de bas en haut, comme en vrai.
  const order = [...cells].sort((a, b) => b.y - a.y || a.x - b.x);
  const shown = new Set(order.slice(0, Math.round(order.length * filled)));
  return (
    <svg className="construction" viewBox="0 0 80 80" role="img" aria-label={filled >= 1 ? `Construction terminée : ${name}` : "Construction mystère en cours"}>
      {cells.map((cell) => (
        <g key={`${cell.x}-${cell.y}`} opacity={shown.has(cell) ? 1 : 0.13}>
          <rect x={cell.x * 10} y={cell.y * 10} width="9.4" height="9.4" rx="1.5" fill={shown.has(cell) ? BRICKS[cell.c] : "#8f9a88"} />
          {shown.has(cell) && <circle cx={cell.x * 10 + 4.7} cy={cell.y * 10 + 4.7} r="2.4" fill="#fff" opacity="0.35" />}
        </g>
      ))}
    </svg>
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
    if (plan.round < 200 || ![18, 24].includes(plan.questionIds.length)) continue;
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
