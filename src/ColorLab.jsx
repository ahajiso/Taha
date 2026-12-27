import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { BASE, LAB_STEPS, LAB_UNNAMED, PAINTS, SECONDARY, labHint, labStep, mixOf, mixSentence } from "./aventures.js";
import { Disc, HiddenPaint, PaintShelf, Recipe, SPIN_TIME } from "./materiel.jsx";
import { hush, say } from "./voix.js";
import { isMuted, playSound } from "./fun.jsx";

// Les découvertes restent sur l'appareil : { couleur: [peinture, peinture] }.
const KEY = "taha-labo-couleurs";
const load = () => {
  try {
    const saved = Object.entries(JSON.parse(localStorage.getItem(KEY)) || {});
    return Object.fromEntries(saved.filter(([color, from]) => Array.isArray(from) && mixOf(...from) === color));
  } catch {
    return {};
  }
};
const store = (found) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch {}
};
const speak = (texts) => !isMuted() && say(texts);

/** Les couleurs de base d'abord ; les autres se fabriquent, et la règle se découvre en jouant. */
export function ColorLab({ onClose }) {
  const dialog = useRef(null);
  const timer = useRef(null);
  const [found, setFound] = useState(load);
  const [pots, setPots] = useState([]);
  const [turns, setTurns] = useState(0);
  const [done, setDone] = useState(false);
  const [rule, setRule] = useState("");
  const [glow, setGlow] = useState([]);
  const names = Object.keys(found);
  const step = labStep(names);
  const goal = step ? step.goal : LAB_STEPS.at(-1).rule;
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    speak(goal);
    return () => {
      clearTimeout(timer.current);
      el.close();
      hush();
    };
  }, []);
  const result = pots.length === 2 ? mixOf(...pots) : null;
  const spinning = turns > 0 && !done;
  const pick = (name) => {
    playSound("tap");
    speak(name);
    setTurns(0);
    setDone(false);
    setRule("");
    // Après un mélange, on repart d'un disque vide.
    setPots(done ? [name] : pots.includes(name) ? pots.filter((p) => p !== name) : [...pots, name].slice(-2));
  };
  const spin = () => {
    setTurns((n) => n + 1);
    setDone(false);
    setRule("");
    setGlow([]);
    playSound("spin");
    // Sur un téléphone, le disque peut être plus haut que l'écran.
    dialog.current.querySelector(".disc-area").scrollIntoView({ block: "nearest" });
    timer.current = setTimeout(() => {
      setDone(true);
      if (!result) return speak(LAB_UNNAMED);
      const next = found[result] ? found : { ...found, [result]: pots };
      const after = labStep(Object.keys(next));
      const learned = after !== step ? step.rule : "";
      setFound(next);
      store(next);
      setRule(learned);
      if (learned) playSound("success");
      speak([mixSentence(...pots), learned, learned && after?.goal]);
    }, SPIN_TIME);
  };
  const restart = () => {
    hush();
    store({});
    setFound({});
    setPots([]);
    setTurns(0);
    setDone(false);
    setRule("");
    setGlow([]);
    speak(LAB_STEPS[0].goal);
  };
  const nuances = names.filter((c) => !SECONDARY.includes(c));
  const missing = step && step !== LAB_STEPS[0] ? step.need - step.finds.filter((c) => names.includes(c)).length : 0;
  return (
    <dialog ref={dialog} className="gentle-session" aria-label="Le labo des couleurs" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <button className="gentle-close" aria-label="Fermer le labo" onClick={onClose}><X size={22} /></button>
      <h2>{goal.replace(/ ([?!:»])/g, "\u00a0$1")}</h2>
      <div className="disc-area"><Disc key={turns} colors={[pots[0], pots[1]]} spin={turns > 0} /></div>
      <p className="lab-result" role="status">
        {done ? (result ? `${pots[0]} + ${pots[1]} = ${result}` : LAB_UNNAMED) : "\u00a0"}
      </p>
      {rule && step && <p className="lab-rule">💡 {rule}</p>}
      <PaintShelf paints={[...BASE, ...SECONDARY.filter((c) => found[c])]} hidden={SECONDARY.filter((c) => !found[c]).length}
        recipes chosen={pots} disabled={spinning} glow={glow} onPick={pick} />
      {nuances.length + missing > 0 && (
        <div className="paint-found" role="group" aria-label="Mes découvertes">
          {nuances.map((c) => (
            <span key={c}>
              <i className="paint-pot" style={{ background: PAINTS[c] }} />
              <strong>{c}</strong>
              <Recipe color={c} from={found[c]} />
            </span>
          ))}
          {Array.from({ length: missing }, (_, i) => <HiddenPaint key={i} />)}
        </div>
      )}
      <button className="gentle-primary" disabled={pots.length < 2 || spinning} onClick={spin}>🌀 Fais tourner le disque</button>
      <div>
        {step && <button className="show-again" disabled={spinning} onClick={() => setGlow(labHint(names).slice(0, 2))}>💡 Un indice</button>}
        {names.length > 0 && <button className="show-again" disabled={spinning} onClick={restart}>↺ Tout recommencer</button>}
      </div>
    </dialog>
  );
}
