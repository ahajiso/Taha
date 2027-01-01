// L'objet du jour à l'écran : la boîte de briques, le jeu d'assemblage et l'étagère des constructions.
import React, { useEffect, useRef, useState } from "react";
import { X, Volume2 } from "lucide-react";
import { BUILD_HELP, COLORS, OBJECTS, builtText, freeSlots, goalText, misfit } from "./constructions.js";
import { Confetti, isMuted, playSound } from "./fun.jsx";
import { hush, say } from "./voix.js";

const speak = (texts) => !isMuted() && say(texts);
const COLOR_NAMES = { r: "rouge", b: "bleue", j: "jaune", v: "verte", g: "grise", n: "noire", o: "orange", w: "blanche" };
const describe = (p) => `Brique ${COLOR_NAMES[p.c]} de ${p.w}`;
const place = (p) => ({ left: `calc(var(--cell) * ${p.x})`, top: `calc(var(--cell) * ${p.y})` });
const look = (p) => ({ "--w": p.w, "--brick": COLORS[p.c] });

export const LooseBricks = ({ pieces }) => (
  <span className="loose-bricks" role="img" aria-label={`${pieces.length} briques`}>
    {pieces.map((p, i) => <i key={i} className="lego" style={look(p)} />)}
  </span>
);
/** Un objet terminé, ou son modèle. */
export function ObjectPicture({ object, className = "" }) {
  return (
    <span className={`lego-board ${className}`} role="img" aria-label={object.name} style={{ "--cols": object.cols, "--rows": object.rows.length }}>
      {object.pieces.map((p, i) => <i key={i} className="lego" style={{ ...look(p), ...place(p) }} />)}
    </span>
  );
}

/** Sur l'accueil : l'objet à construire et les briques déjà gagnées. */
export function DayObject({ boxes, late, onBuild }) {
  const box = boxes.find((b) => !b.built);
  const second = box && box !== boxes[0];
  return (
    <section className="day-object" aria-label="L’objet du jour">
      {box ? (
        <>
          <ObjectPicture object={box.object} />
          <div>
            <small>{second ? "Encore un objet, si tu veux" : "L’objet du jour"}</small>
            <h2>{goalText(box.object).replace(" !", "\u00a0!")}</h2>
            {box.ready ? (
              <button className="build-open" onClick={() => onBuild(box)}>🧱 Construire maintenant</button>
            ) : (
              <>
                <progress max={box.object.pieces.length} value={box.bricks.length} aria-label="Briques gagnées" />
                <p>
                  <strong>{box.bricks.length} / {box.object.pieces.length} briques</strong>
                  {" · "}encore {box.missing} défi{box.missing > 1 ? "s" : ""}
                </p>
                {box.bricks.length > 0 && <LooseBricks pieces={box.bricks} />}
              </>
            )}
          </div>
        </>
      ) : (
        <>
          {boxes.map((b) => <ObjectPicture key={b.object.id} object={b.object} />)}
          <div><h2>Tu as tout construit aujourd’hui{"\u00a0"}!</h2><p>Demain, un nouvel objet t’attend.</p></div>
        </>
      )}
      {late && (
        <button className="build-late" onClick={() => onBuild(late)}>🧱 Il te reste {late.object.name} d’hier à construire</button>
      )}
    </section>
  );
}

export function Shelf({ constructions = [] }) {
  const list = [...constructions].sort((a, b) => a.day.localeCompare(b.day));
  return (
    <div className="shelf">
      <strong>Mes constructions{list.length > 0 && ` (${list.length})`}</strong>
      {list.length ? (
        <div className="shelf-row">
          {list.slice(-12).reverse().map((c) => <ObjectPicture key={`${c.day}-${c.object}`} object={OBJECTS[c.object]} />)}
        </div>
      ) : (
        <small>Ton premier objet construit viendra se ranger ici.</small>
      )}
    </div>
  );
}

/* Une construction commencée est gardée sur l'appareil jusqu'à la dernière brique. */
const DRAFT = "taha-construction-en-cours";
const loadDraft = (key, count) => {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT));
    if (saved?.key === key && Number.isInteger(saved.placed) && saved.placed > 0 && saved.placed < count) return saved.placed;
  } catch {}
  return 0;
};
const saveDraft = (key, placed) => {
  try {
    localStorage.setItem(DRAFT, JSON.stringify({ key, placed }));
  } catch {}
};
const shuffled = (list) => list.map((i) => [(i * 7 + 3) % 11, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, i]) => i);

/** Le modèle, la construction et les briques de l'étage : on cherche la bonne brique et la bonne place. */
export function Assembly({ object, placed, chosen, help, message, onChoose, onPut }) {
  const { pieces } = object;
  const board = useRef(null);
  const drag = useRef(null);
  const [offset, setOffset] = useState(null);
  const free = freeSlots(object, placed);
  const done = !free.length;
  // On peut glisser la brique, ou la toucher puis toucher sa place.
  const startDrag = (e, i) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { i, x: e.clientX, y: e.clientY, moved: false };
  };
  const moveDrag = (e) => {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x, y = e.clientY - d.y;
    if (!d.moved && Math.hypot(x, y) < 8) return;
    d.moved = true;
    setOffset({ i: d.i, x, y });
  };
  const endDrag = (e) => {
    const d = drag.current;
    if (!d?.moved) return;
    setOffset(null);
    const area = board.current.getBoundingClientRect();
    const cell = area.width / object.cols;
    const x = (e.clientX - area.left) / cell, y = (e.clientY - area.top) / cell;
    const distance = (i) => Math.hypot(pieces[i].x + pieces[i].w / 2 - x, pieces[i].y + 0.5 - y);
    const nearest = [...free].sort((a, b) => distance(a) - distance(b))[0];
    if (distance(nearest) <= 0.8 + pieces[nearest].w / 2) onPut(d.i, nearest);
  };
  const click = (i) => {
    const dragged = drag.current?.moved;
    drag.current = null;
    if (!dragged) onChoose(i);
  };
  return (
    <>
      <div className={`build-area ${done ? "build-done" : ""}`}>
        {!done && (
          <figure className="build-model">
            <ObjectPicture object={object} />
            <figcaption>Le modèle</figcaption>
          </figure>
        )}
        <div className="lego-board build-board" ref={board} role="group" aria-label="Ta construction">
          {pieces.map((p, i) => placed.has(i) && <i key={i} className="lego lego-placed" role="img" aria-label={`${describe(p)} posée`} style={{ ...look(p), ...place(p) }} />)}
          {free.map((i) => (
            <button key={i} className={`lego-slot ${help && chosen !== null && !misfit(object, chosen, i) ? "answer-glow" : ""}`} style={{ "--w": pieces[i].w, ...place(pieces[i]) }}
              aria-label={`Place de ${pieces[i].w}, colonne ${pieces[i].x + 1}`} disabled={chosen === null} onClick={() => onPut(chosen, i)} />
          ))}
        </div>
      </div>
      {!done && (
        <>
          <p className="build-message" role="status">{message || (chosen === null ? "Choisis une brique." : "Touche sa place.")}</p>
          <div className="build-tray" role="group" aria-label="Tes briques">
            {shuffled(free).map((i) => (
              <button key={i} className="lego" aria-label={describe(pieces[i])} aria-pressed={chosen === i}
                style={{ ...look(pieces[i]), ...(offset?.i === i ? { transform: `translate(${offset.x}px, ${offset.y}px)`, zIndex: 5 } : {}) }}
                onPointerDown={(e) => startDrag(e, i)} onPointerMove={moveDrag} onPointerUp={endDrag}
                onPointerCancel={() => { drag.current = null; setOffset(null); }} onClick={() => click(i)} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
/** Le même chantier sur la télé, à regarder. */
export function AssemblyPicture({ object, placed, chosen, help }) {
  const { pieces } = object;
  const free = freeSlots(object, placed);
  return (
    <>
      <div className="lego-board build-board">
        {pieces.map((p, i) => placed.has(i) && <i key={i} className="lego lego-placed" style={{ ...look(p), ...place(p) }} />)}
        {free.map((i) => <i key={i} className={`lego-slot ${help && chosen !== null && !misfit(object, chosen, i) ? "answer-glow" : ""}`} style={{ "--w": pieces[i].w, ...place(pieces[i]) }} />)}
      </div>
      <div className="tv-bricks">
        {shuffled(free).map((i) => <i key={i} className={`lego ${chosen === i ? "tv-taken" : ""}`} style={look(pieces[i])} />)}
      </div>
    </>
  );
}

/** La construction en solo, avec les briques gagnées dans la journée. */
export function Builder({ box, onBuilt, onClose }) {
  const { object } = box;
  const { pieces } = object;
  const key = `${box.day}:${object.id}`;
  const dialog = useRef(null);
  const [placed, setPlaced] = useState(() => {
    // On reprend au début d'un étage.
    const count = loadDraft(key, pieces.length);
    return new Set(pieces.flatMap((p, i) => (p.y > pieces[count].y ? [i] : [])));
  });
  const [chosen, setChosen] = useState(null);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState("");
  const done = placed.size === pieces.length;
  const free = freeSlots(object, placed);

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    speak([goalText(object), BUILD_HELP]);
    return () => {
      el.close();
      hush();
    };
  }, []);

  const put = (brick, slot) => {
    setChosen(null);
    const why = misfit(object, brick, slot);
    if (why) {
      playSound("oops");
      speak(why);
      setMessage(why);
      setMisses((n) => n + 1);
      return;
    }
    const next = new Set(placed).add(slot);
    setPlaced(next);
    setMessage("");
    playSound("click");
    if (free.length === 1) setMisses(0);
    if (next.size < pieces.length) return saveDraft(key, next.size);
    saveDraft("", 0);
    playSound("fanfare");
    speak(builtText(object));
    dialog.current.scrollTo?.(0, 0);
    onBuilt({ day: box.day, object: object.id });
  };
  const choose = (i) => {
    playSound("tap");
    setMessage("");
    setChosen((old) => (old === i ? null : i));
  };

  return (
    <dialog ref={dialog} className="gentle-session builder" aria-label={`Construire ${object.name}`}
      style={{ "--cols": object.cols, "--rows": object.rows.length }}
      onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <button className="gentle-close" aria-label="Fermer la construction" onClick={onClose}><X size={22} /></button>
      {done && <Confetti seed={pieces.length} count={60} />}
      <h2>{(done ? builtText(object) : goalText(object)).replaceAll(" !", "\u00a0!")}</h2>
      <Assembly object={object} placed={placed} chosen={chosen} help={misses >= 2} message={message} onChoose={choose} onPut={put} />
      {done ? (
        <button className="gentle-primary" onClick={onClose}>La ranger sur mon étagère</button>
      ) : (
        <div className="build-foot">
          <button className="show-again" onClick={() => say([goalText(object), BUILD_HELP])}><Volume2 size={18} /> Écouter</button>
          <span>{placed.size} / {pieces.length} briques posées</span>
        </div>
      )}
    </dialog>
  );
}
