// Le matériel des exercices : briques, disque de couleurs, horloge, monnaie, train.
import React, { useState } from "react";
import { BASE, PAINTS, PRIMARY, mixOf, recipeOf } from "./aventures.js";
import { usePeople } from "./prenoms.js";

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
  // Un prénom choisi par la famille n'est pas découpé en syllabes : il garde une couleur neutre.
  const names = new Set(usePeople().flatMap((p) => p.name.split(" ")));
  const whole = (word) => names.has(word.replace(/^[dq]u?[’']|[.,!?]+$/g, ""));
  return (
    <button className="colored-sentence" onClick={onRead} aria-label="Écouter la phrase">
      {text.split(" ").map((word, w) => (
        <span className="sentence-word" key={w}>
          {whole(word) ? <b>{word}</b> : word.split("·").map((p, i) => <b key={i} className={`tone-${i % 2}`}>{p}</b>)}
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

/* Les pots, rangés : couleurs de base, blanc et noir, puis couleurs secondaires.
   « hidden » : places vides des couleurs encore à découvrir. */
export function PaintShelf({ paints, chosen, disabled, glow = [], hidden = 0, recipes = false, onPick }) {
  const rows = [
    ["Les couleurs de base", paints.filter((c) => PRIMARY.includes(c))],
    ["Le blanc et le noir", paints.filter((c) => BASE.includes(c) && !PRIMARY.includes(c))],
    ["Les couleurs secondaires", paints.filter((c) => !BASE.includes(c)), hidden],
  ];
  return (
    <div className="paint-shelf">
      {rows.map(([title, names, empty = 0]) => names.length + empty > 0 && (
        <div className="paint-row" role="group" aria-label={title} key={title}>
          <small>{title}</small>
          <div className="paint-pots">
            {names.map((name) => (
              <button key={name} aria-label={`Peinture ${name}`} aria-pressed={chosen.includes(name)}
                className={glow.includes(name) ? "answer-glow" : ""} disabled={disabled} onClick={() => onPick(name)}>
                <i className="paint-pot" style={{ background: PAINTS[name] }} />
                <strong>{name}</strong>
                {recipes && !BASE.includes(name) && <Recipe color={name} />}
              </button>
            ))}
            {Array.from({ length: empty }, (_, i) => <HiddenPaint key={i} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
export const HiddenPaint = () => (
  <span className="paint-hidden" role="img" aria-label="Couleur à découvrir"><i className="paint-pot">?</i></span>
);
/* La recette d'une couleur, en deux pastilles. */
export function Recipe({ color, from = recipeOf(color) }) {
  return (
    <span className="paint-recipe" role="img" aria-label={`${from[0]} et ${from[1]}`}>
      <i style={{ background: PAINTS[from[0]] }} />+<i style={{ background: PAINTS[from[1]] }} />
    </span>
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

/* Des objets à toucher pour compter. Ils montrent l'histoire, jamais le résultat. */
export function Counters({ a, b, operation, scene, symbol }) {
  const people = usePeople();
  const [touched, setTouched] = useState([]);
  const toggle = (key) => setTouched((old) => (old.includes(key) ? old.filter((k) => k !== key) : [...old, key]));
  const picture = scene === "autobus" || scene === "cachette" ? "🧒" : scene === "calcul" ? "🧱" : symbol;
  const group = (count, name, className = "") => (
    <span className={`counter-group ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const key = `${name}${i}`, order = touched.indexOf(key);
        const away = operation === "moins" && !["ecart", "manque"].includes(scene);
        return (
          <button key={key} className={`counter ${order >= 0 ? (away ? "counter-away" : "counter-on") : ""}`}
            aria-label={`Objet ${name}${i + 1}`} aria-pressed={order >= 0} onClick={() => toggle(key)}>
            <span aria-hidden="true">{picture}</span>
            {order >= 0 && !away && <b>{order + 1}</b>}
          </button>
        );
      })}
    </span>
  );
  if (operation === "partage") {
    const names = people.slice(b === 3 ? 0 : 1).map((p) => p.name);
    const given = touched.length;
    return (
      <div className="counters">
        <span className="counter-group">
          {Array.from({ length: a - given }, (_, i) => (
            <button key={i} className="counter" aria-label={`Donner une brique ${i + 1}`} onClick={() => setTouched((old) => [...old, old.length])}>{symbol}</button>
          ))}
        </span>
        <div className="share-row">
          {names.map((name, i) => (
            <div key={name}><strong>{name}</strong><span>{symbol.repeat(Math.floor((given + b - 1 - i) / b))}</span></div>
          ))}
        </div>
        {given > 0 && <button className="trace-clear" onClick={() => setTouched([])}>Recommencer le partage</button>}
        <p className="tiny-guide">Touche une brique pour la donner.</p>
      </div>
    );
  }
  if (scene === "ecart")
    return (
      <div className="counters">
        <div className="counter-row"><strong>{people[0].name}</strong>{group(a, "a", "in-line")}</div>
        <div className="counter-row"><strong>{people[1].name}</strong>{group(b, "b", "in-line")}</div>
        <p className="tiny-guide">Compare les deux lignes. Touche pour compter.</p>
      </div>
    );
  if (scene === "manque")
    return (
      <div className="counters">
        <span className="counter-group in-line">
          {Array.from({ length: a }, (_, i) => {
            const order = touched.indexOf(i);
            return i < b ? <span key={i} className="counter">🧱</span> : (
              <button key={i} className="counter counter-slot" aria-label={`Place vide ${i - b + 1}`} aria-pressed={order >= 0} onClick={() => toggle(i)}>{order >= 0 ? <b>{order + 1}</b> : ""}</button>
            );
          })}
        </span>
        <p className="tiny-guide">Touche les places vides pour les compter.</p>
      </div>
    );
  return (
    <div className="counters">
      {group(a, "a")}
      {operation === "plus" && b > 0 && <><b className="counter-plus">+</b>{group(b, "b")}</>}
      <p className="tiny-guide">{operation === "plus" ? "Touche les dessins pour les compter." : b ? `Touche ${b} dessin${b > 1 ? "s" : ""} pour ${b > 1 ? "les" : "l’"} enlever, puis compte ce qui reste.`.replace("l’ enlever", "l’enlever") : ""}</p>
    </div>
  );
}
export function BeadTray({ count, onChange }) {
  return (
    <div className="quantity-tray" aria-label="Ton plateau">
      {Array.from({ length: 12 }, (_, i) => (
        <button key={i} className={i < count ? "filled" : "empty"} aria-label={i < count ? `Retirer la bille ${i + 1}` : `Poser une bille ${i + 1}`}
          onClick={() => onChange(i < count ? count - 1 : count + 1)}>
          {i < count && <span className="simple-bead" />}
        </button>
      ))}
    </div>
  );
}
export function TensBoard({ tens, units, onChange }) {
  return (
    <>
      <div className="tens-board">
        <div className="tens-column">
          <span>dizaines</span>
          <div className="tens-items">
            {Array.from({ length: tens }, (_, i) => (
              <button key={i} className="ten-bar" aria-label={`Enlever la barre ${i + 1}`} onClick={() => onChange(tens - 1, units)}>
                {Array.from({ length: 10 }, (_, j) => <i key={j} />)}
              </button>
            ))}
          </div>
          <b>{tens}</b>
        </div>
        <div className="tens-column">
          <span>unités</span>
          <div className="tens-items">
            {Array.from({ length: units }, (_, i) => (
              <button key={i} className="unit-cube" aria-label={`Enlever la brique ${i + 1}`} onClick={() => onChange(tens, units - 1)} />
            ))}
          </div>
          <b>{units}</b>
        </div>
      </div>
      <div className="tens-actions">
        <button className="add-bead" disabled={tens >= 9} onClick={() => onChange(tens + 1, units)}>➕ Une barre de dix</button>
        <button className="add-bead" disabled={units >= 9} onClick={() => onChange(tens, units + 1)}>➕ Une brique</button>
      </div>
    </>
  );
}
