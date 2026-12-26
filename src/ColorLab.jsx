import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { PAINTS, mixOf } from "./aventures.js";
import { Disc, SPIN_TIME } from "./materiel.jsx";
import { hush, say } from "./voix.js";
import { isMuted, playSound } from "./fun.jsx";

const POTS = ["rouge", "jaune", "bleu", "blanc", "noir", "orange", "vert"];
/** Mélanges libres, sans question ni note. */
export function ColorLab({ onClose }) {
  const dialog = useRef(null);
  const timer = useRef(null);
  const [pots, setPots] = useState([]);
  const [turns, setTurns] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => {
      clearTimeout(timer.current);
      el.close();
      hush();
    };
  }, []);
  const result = pots.length === 2 ? mixOf(...pots) : null;
  const pick = (name) => {
    clearTimeout(timer.current);
    playSound("tap");
    if (!isMuted()) say(name);
    setTurns(0);
    setDone(false);
    setPots((old) => (old.includes(name) ? old.filter((p) => p !== name) : [...old, name].slice(-2)));
  };
  const spin = () => {
    setTurns((n) => n + 1);
    setDone(false);
    playSound("spin");
    timer.current = setTimeout(() => {
      setDone(true);
      if (result && !isMuted()) say(result);
    }, SPIN_TIME);
  };
  return (
    <dialog ref={dialog} className="gentle-session" aria-label="Le labo des couleurs" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <button className="gentle-close" aria-label="Fermer le labo" onClick={onClose}><X size={22} /></button>
      <h2>Choisis deux couleurs, puis fais tourner !</h2>
      <div className="disc-area"><Disc key={turns} colors={[pots[0], pots[1]]} spin={turns > 0} /></div>
      <p className="lab-result" role="status">
        {done ? (result ? `${pots[0]} + ${pots[1]} = ${result}` : "Une couleur sans nom ! Comment l’appellerais-tu ?") : "\u00a0"}
      </p>
      <div className="paint-pots">
        {POTS.map((name) => (
          <button key={name} aria-label={`Peinture ${name}`} aria-pressed={pots.includes(name)} onClick={() => pick(name)}>
            <i className="paint-pot" style={{ background: PAINTS[name] }} />
            <strong>{name}</strong>
          </button>
        ))}
      </div>
      <button className="gentle-primary" disabled={pots.length < 2} onClick={spin}>🌀 Fais tourner le disque</button>
    </dialog>
  );
}
