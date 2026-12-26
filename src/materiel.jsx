// Le matériel des exercices : briques, disque de couleurs, horloge, monnaie, train.
import React from "react";
import { PAINTS, mixOf } from "./aventures.js";

const BRICK_COLORS = ["#d8463c", "#2f7fd0", "#f2b921", "#3f9d55", "#8a5cc0", "#ef8330"];
const DARK_TEXT = new Set(["#f2b921"]);
export function Brick({ text, index = 0, pressed, label, className = "", ...props }) {
  const color = BRICK_COLORS[index % BRICK_COLORS.length];
  const plain = pressed !== undefined;
  return (
    <button className={`brick ${className}`} aria-label={label || text} aria-pressed={pressed}
      style={{ "--brick": plain ? (pressed ? "#3f9d55" : "#2f7fd0") : color, color: !plain && DARK_TEXT.has(color) ? "#4a3500" : "#fff" }} {...props}>
      {text}
    </button>
  );
}
export function Bricks({ parts, hole = -1, joined = false }) {
  return (
    <div className={`brick-wall ${joined ? "brick-joined" : ""}`} aria-label={hole >= 0 ? "Un mur avec une brique à trouver" : parts.join("")}>
      {parts.map((p, i) => (
        <span key={i} className={`brick ${i === hole ? "brick-hole" : ""}`}
          style={{ "--brick": BRICK_COLORS[i % 6], color: i % 6 === 2 ? "#4a3500" : "#fff" }}>{p}</span>
      ))}
    </div>
  );
}

/* Lecture en couleurs : une syllabe rouge, une syllabe bleue. */
export function ColoredWord({ parts, onSay }) {
  return (
    <div className="colored-word">
      {parts.map((p, i) => (
        <button key={i} className={`tone-${i % 2}`} aria-label={`Écouter la syllabe ${p}`} onClick={() => onSay(p)}>{p}</button>
      ))}
    </div>
  );
}
export function Sentence({ text, onRead }) {
  return (
    <button className="colored-sentence" onClick={onRead} aria-label="Écouter la phrase">
      {text.split(" ").map((word, w) => (
        <span className="sentence-word" key={w}>
          {word.split("·").map((p, i) => <b key={i} className={`tone-${i % 2}`}>{p}</b>)}
        </span>
      ))}
    </button>
  );
}

/* Le disque : deux couleurs qui se fondent quand il tourne. */
export const SPIN_TIME = 3000;
const blend = (a, b) => {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return `rgb(${x.map((v, i) => Math.round((v + y[i]) / 2)).join(",")})`;
};
export function Disc({ colors, spin }) {
  const [a, b] = colors;
  const one = PAINTS[a] || "#ece9df", two = PAINTS[b] || "#ece9df";
  const mixed = a && b ? PAINTS[mixOf(a, b)] || blend(one, two) : "transparent";
  const sectors = Array.from({ length: 8 }, (_, i) => `${i % 2 ? two : one} ${i * 45}deg ${(i + 1) * 45}deg`).join(",");
  return (
    <div className={`disc ${spin ? "disc-spin" : ""}`} role="img"
      aria-label={`Disque ${a || "vide"} et ${b || "à compléter"}${spin ? `, il devient ${mixOf(a, b) || "d’une nouvelle couleur"}` : ""}`}>
      <span className="disc-sectors" style={{ background: `conic-gradient(${sectors})` }} />
      <span className="disc-mix" style={{ background: mixed }} />
      <span className="disc-pin" />
      {!b && <span className="disc-unknown">?</span>}
    </div>
  );
}

export function Clock({ hour, minutes }) {
  const hand = (angle, length, width, color) => (
    <line x1="100" y1="100" x2={100 + length * Math.sin((angle * Math.PI) / 180)} y2={100 - length * Math.cos((angle * Math.PI) / 180)}
      stroke={color} strokeWidth={width} strokeLinecap="round" />
  );
  return (
    <svg className="clock" viewBox="0 0 200 200" role="img" aria-label="Une horloge à lire">
      <circle cx="100" cy="100" r="92" fill="#fff" stroke="#2f7fd0" strokeWidth="8" />
      {Array.from({ length: 12 }, (_, i) => {
        const angle = ((i + 1) * Math.PI) / 6;
        return <text key={i} x={100 + 72 * Math.sin(angle)} y={107 - 72 * Math.cos(angle)} textAnchor="middle" fontSize="20" fontWeight="800" fill="#48604d">{i + 1}</text>;
      })}
      {hand(minutes * 6, 60, 5, "#2f7fd0")}
      {hand((hour % 12) * 30 + minutes / 2, 38, 9, "#d8463c")}
      <circle cx="100" cy="100" r="6" fill="#48604d" />
    </svg>
  );
}
export function Coins({ values }) {
  return (
    <div className="coins">
      {values.map((v, i) => (
        <span key={i} className={v >= 5 ? `note note-${v}` : "coin"}>{v} €</span>
      ))}
    </div>
  );
}
export function Train({ values }) {
  return (
    <div className="number-train" aria-label={`Train : ${values.join(", ")}`}>
      <span aria-hidden="true">🚂</span>
      {values.map((v, i) => <b key={i} className={v === "?" ? "missing" : ""}>{v}</b>)}
    </div>
  );
}
export function TenBars({ count }) {
  return (
    <div className="ten-bars" role="img" aria-label="Des barres de dix briques et des briques seules">
      {Array.from({ length: Math.floor(count / 10) }, (_, i) => (
        <span className="ten" key={i}>{Array.from({ length: 10 }, (_, j) => <i key={j} />)}</span>
      ))}
      <span className="ones">{Array.from({ length: count % 10 }, (_, i) => <i key={i} />)}</span>
    </div>
  );
}
