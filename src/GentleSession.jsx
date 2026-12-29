import React, { useEffect, useRef, useState } from "react";
import { X, Volume2, RotateCcw } from "lucide-react";
import { DAILY_ID } from "./daily.js";
import { Buddy, Confetti, playSound, cheer, completedToday, retry, isMuted } from "./fun.jsx";
import { LooseBricks } from "./construction.jsx";
import { BOX_FULL, bricksWon, dayBoxes } from "./constructions.js";
import { say, hush, ISLAND_DONE, syllable } from "./voix.js";
import { questionWithNames, usePeople, withNames } from "./prenoms.js";
import { PAINTS, mixOf, some } from "./aventures.js";
import { BeadTray, Brick, Bricks, Clock, Counters, Coins, ColoredWord, Disc, PaintShelf, Sentence, SPIN_TIME, TenBars, TensBoard, Train } from "./materiel.jsx";

const readQuestion = (q) => [q.hands.sayPrompt || q.prompt, q.hands.say, q.hands.sayMore];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function GentleSession({ mission, onFinish, onClose, onBuild, attempts = [], constructions = [] }) {
  const [index, setIndex] = useState(() => {
    const first = mission.questionIds.findIndex(
      (id) => !attempts.some((a) => a.day === mission.day && a.round === mission.round && a.questionIds?.includes(id)),
    );
    return Math.max(0, first);
  });
  const [run, setRun] = useState(0);
  const [stage, setStage] = useState("try");
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const dialog = useRef(null);
  const people = usePeople();
  const q = questionWithNames(mission.questions[index], people);
  const material = q.hands;
  const isLast = index === mission.questions.length - 1;

  useEffect(() => {
    const previous = document.activeElement;
    const el = dialog.current;
    el.showModal();
    return () => {
      el.close();
      previous?.focus();
      hush();
    };
  }, []);
  useEffect(() => {
    dialog.current?.scrollTo?.(0, 0);
  }, [index, stage]);

  const finish = async ({ value, tries, helped }) => {
    playSound(isLast ? "fanfare" : "success");
    const praise = isLast ? ISLAND_DONE : withNames(cheer(index + tries), people);
    // Refaire un défi déjà réussi aujourd'hui ne redonne pas de briques.
    const before = completedToday(attempts, mission.day);
    const bricks = before.has(q.id) ? [] : bricksWon(mission.day, before.size);
    const boxes = dayBoxes(mission.day, before.size + (bricks.length ? 1 : 0), constructions);
    const box = boxes.findLast((b) => b.bricks.length);
    const full = bricks.length > 0 && box.ready;
    setSaving(true);
    const saved = await onFinish({
      id: crypto.randomUUID(),
      missionId: DAILY_ID,
      date: new Date().toISOString(),
      day: mission.day,
      round: mission.round,
      questionIds: [q.id],
      answers: [q.answer],
      responses: [JSON.stringify({ value, tries, helped })],
    });
    setSaving(false);
    setResult({ ...saved, bricks, box, toBuild: boxes.find((b) => b.ready && !b.built), cheer: praise });
    setStage("done");
    if (!isMuted()) say([praise, ...[material.sayFeedback].flat(), full && BOX_FULL]);
  };
  const goTo = (next) => {
    hush();
    setIndex(next);
    setRun((n) => n + 1);
    setStage("try");
  };
  const askClose = () => (stage === "done" ? onClose() : setConfirmClose(true));

  return (
    <div className="gentle-overlay">
      <dialog
        ref={dialog}
        className="gentle-session"
        onCancel={(e) => {
          e.preventDefault();
          if (!saving) askClose();
        }}
        aria-modal="true"
        aria-label={mission.title}
      >
        <button className="gentle-close" aria-label="Fermer l’atelier" disabled={saving} onClick={askClose}>
          <X size={22} />
        </button>
        <span className="gentle-atelier-label">{material.title || mission.title}</span>
        <div className="journey-position" aria-label={`Étape ${index + 1} sur ${mission.questions.length}`}>
          <span>Étape {index + 1} sur {mission.questions.length}</span>
          <progress max={mission.questions.length} value={index + (stage === "done" ? 1 : 0)} />
        </div>
        {confirmClose ? (
          <>
            <h2>Faire une pause ?</h2>
            <p>Les étapes terminées sont conservées. Cet essai en cours n’est pas encore enregistré.</p>
            <div className="gentle-actions">
              <button onClick={onClose}>Quitter l’atelier</button>
              <button className="strong" onClick={() => setConfirmClose(false)}>Continuer</button>
            </div>
          </>
        ) : stage === "done" ? (
          <>
            <Confetti seed={index + 1} count={isLast ? 60 : 28} />
            <Buddy name={material.ami} mood="happy" message={result.cheer} />
            <h2>{isLast ? "Tu as terminé ce parcours !" : result.bricks.length ? `Tu gagnes ${result.bricks.length} briques !` : "Défi réussi !"}</h2>
            {result.bricks.length > 0 && (
              <div className="won-bricks">
                <LooseBricks pieces={result.bricks} />
                <span>{result.box.ready ? BOX_FULL : `Ta boîte : ${result.box.bricks.length} / ${result.box.object.pieces.length} briques`}</span>
              </div>
            )}
            {material.format === "briques" && (
              <Bricks parts={material.target.split("-")} joined />
            )}
            {material.result && <span className="paint-result" style={{ background: PAINTS[material.result] }} aria-hidden="true" />}
            <p className="done-feedback">{material.feedback || "Tu as pris le temps d’essayer et d’observer."}</p>
            <p className="gentle-save" role="status">
              {result.saved
                ? "Ton atelier est enregistré."
                : result.durable
                  ? "Ton atelier est gardé sur cet appareil, en attendant la connexion."
                  : "Garde cette page ouverte et demande à un adulte de rétablir la connexion."}
            </p>
            {result.toBuild && <button className="build-open" onClick={() => onBuild(result.toBuild)}>🧱 Construire {result.toBuild.object.name}</button>}
            <div className="gentle-actions">
              {isLast ? (
                <button onClick={() => goTo(0)}><RotateCcw size={16} /> Refaire le parcours</button>
              ) : (
                <button className="strong" onClick={() => goTo(index + 1)}>Étape suivante</button>
              )}
              <button className={isLast ? "strong" : ""} onClick={onClose}>
                {isLast ? "Choisir un autre atelier" : "Faire une pause"}
              </button>
            </div>
            <div className="real-world">
              <strong>Avec un adulte, loin de l’écran</strong>
              <p>{material.offline}</p>
              {material.objectif && <small className="objective">Objectif CP : {material.objectif}</small>}
            </div>
          </>
        ) : (
          <Step key={`${q.id}-${run}`} q={q} saving={saving} onSuccess={finish} />
        )}
      </dialog>
    </div>
  );
}

/** Une question. Elle est posée (et lue) d'abord ; les réponses n'arrivent qu'ensuite. */
function Step({ q, saving, onSuccess }) {
  const h = q.hands;
  const [ready, setReady] = useState(isMuted);
  const [selected, setSelected] = useState(null);
  const [placed, setPlaced] = useState([]);
  const [digits, setDigits] = useState("");
  const [taps, setTaps] = useState(0);
  const [beads, setBeads] = useState(0);
  const [blocks, setBlocks] = useState([0, 0]);
  const [pots, setPots] = useState([]);
  const [traced, setTraced] = useState(false);
  const [disc, setDisc] = useState({ turns: 0, colors: null });
  const [spinning, setSpinning] = useState(false);
  const [tries, setTries] = useState(0);
  const [help, setHelp] = useState(false);
  const [message, setMessage] = useState("");
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    if (!isMuted()) say(readQuestion(q)).then(() => alive.current && setReady(true));
    // Une voix qui se bloque ne doit jamais bloquer l'exercice.
    const limit = setTimeout(() => setReady(true), 20000);
    return () => {
      alive.current = false;
      clearTimeout(limit);
      hush();
    };
  }, []);

  const touch = () => {
    setMessage("");
    playSound("tap");
  };
  const value =
    h.kind === "bricks" ? placed.map((i) => h.bricks[i]).join("-")
      : h.kind === "number" ? digits.replace(/^0+(?=\d)/, "")
        : h.kind === "beads" ? String(beads)
        : h.kind === "tens" ? String(blocks[0] * 10 + blocks[1])
        : h.kind === "clap" ? String(taps)
          : h.kind === "paint" ? [...pots].sort().join("+")
            : h.kind === "trace" ? (traced ? h.target : "")
              : selected || "";
  const complete =
    h.kind === "bricks" ? placed.length === h.count : h.kind === "paint" ? pots.length === 2 : h.kind === "clap" ? taps > 0 : ["beads", "tens"].includes(h.kind) ? value !== "0" : value !== "";
  const correct = h.kind === "paint" ? mixOf(...pots) === h.result : value === h.target;

  const spin = async (colors) => {
    setSpinning(true);
    setDisc((d) => ({ turns: d.turns + 1, colors }));
    playSound("spin");
    await wait(SPIN_TIME);
    if (alive.current) setSpinning(false);
    await wait(700);
  };
  const check = async () => {
    if (saving || spinning || !complete) return;
    hush();
    if (h.kind === "paint") await spin(pots);
    else if (h.format === "disque" && !disc.colors) await spin(h.mix);
    else if (h.format === "pot") await spin([h.mix[0], selected]);
    if (!alive.current) return;
    if (correct) return onSuccess({ value: h.target, tries, helped: help });
    playSound("oops");
    const again = retry(tries);
    setTries((n) => Math.min(50, n + 1));
    if (!isMuted()) say(again);
    setMessage(`${again} ${wrongHint(h, { pots, selected, value })}`);
    if (h.kind === "bricks") setPlaced([]);
    if (h.kind === "clap") setTaps(0);
    if (h.kind === "number") setDigits("");
  };
  const showHelp = () => {
    setHelp(true);
    say(h.demo);
  };
  // Après trois essais, la bonne réponse brille : on apprend, on ne reste pas bloqué.
  const reveal = tries >= 3;
  const colors = disc.colors || (h.format === "pot" ? [h.mix[0], null] : h.mix);

  return (
    <>
      <Buddy name={h.ami} message={null} small />
      <h2>{q.prompt.replace(/ ([?!:»])/g, "\u00a0$1")}</h2>
      <button className="gentle-listen" onClick={() => say(readQuestion(q))}>
        <Volume2 size={23} /> Écouter
      </button>

      <div className="question-support">
        {h.symbol && !h.counters && h.kind !== "trace" && <span className="discovery-picture" aria-hidden="true">{h.symbol}</span>}
        {h.speaker && (
          <button className="big-speaker" aria-label="Écouter la syllabe" onClick={() => say([h.say, h.sayMore])}><Volume2 size={54} /></button>
        )}
        {h.say && !h.speaker && (
          <button className="show-again" onClick={() => say(h.say)}><Volume2 size={18} /> Écouter le mot</button>
        )}
        {h.display && <b className="match-display">{h.display}</b>}
        {h.written && <ColoredWord parts={h.written} onSay={(s) => say(syllable(s))} />}
        {h.sentence && (
          <Sentence text={h.sentence} onRead={() => { setHelp(true); say(h.saySentence); }} />
        )}
        {h.pieces && <Bricks parts={h.pieces.map((p) => (p === "?" && selected ? selected : p))} hole={h.pieces.indexOf("?")} />}
        {h.train && <Train values={h.train} />}
        {h.clock && <Clock hour={h.clock[0]} minutes={h.clock[1]} />}
        {h.counters && <Counters {...h.counters} symbol={h.symbol} />}
        {h.coins && <Coins values={h.coins} />}
        {h.bars !== undefined && <TenBars count={h.bars} />}
        {(h.mix || h.kind === "paint") && (
          <div className="disc-area">
            <Disc key={disc.turns} colors={h.kind === "paint" && !disc.colors ? [pots[0], pots[1]] : colors} spin={disc.turns > 0} />
            {["pot", "recette"].includes(h.format) && (
              <span className="paint-goal">à obtenir<i style={{ background: PAINTS[h.result] }} /></span>
            )}
          </div>
        )}
        {h.mixReveal && (
          <button className="add-bead" disabled={spinning} onClick={() => spin(h.mix)}>🌀 Fais tourner le disque</button>
        )}
      </div>

      {!ready ? (
        <button className="answers-soon" onClick={() => { hush(); setReady(true); }}>Je suis prêt à répondre</button>
      ) : (
        <div className="answer-area">
          {h.kind === "match" && (
            <div className={`material-options match-options ${h.choices.some((c) => c.symbol || c.color) ? "" : "text-choices"}`}>
              {h.choices.map((c) => {
                const glow = reveal && c.value === h.target ? "answer-glow" : "";
                const pick = () => {
                  touch();
                  setSelected(c.value);
                  if (h.format === "pot") setDisc({ turns: 0, colors: null });
                  const spoken = c.say || (h.category ? c.label : null);
                  if (spoken) say(spoken);
                };
                return h.brickChoices || h.format === "manque" || h.format === "oreille" ? (
                  <Brick key={c.value} text={c.label} pressed={selected === c.value} className={glow} onClick={pick} />
                ) : (
                  <button key={c.value} className={glow} aria-label={c.label} aria-pressed={selected === c.value} onClick={pick}>
                    {c.color && <i className="paint-pot" style={{ background: c.color }} />}
                    {c.symbol && <span aria-hidden="true">{c.symbol}</span>}
                    {!c.hideLabel && <strong>{c.label}</strong>}
                  </button>
                );
              })}
            </div>
          )}
          {h.kind === "bricks" && (
            <>
              <div className="brick-wall" aria-label="Ton mur">
                {Array.from({ length: h.count }, (_, slot) =>
                  placed[slot] === undefined ? (
                    <span className="brick brick-empty" key={slot} />
                  ) : (
                    <Brick key={slot} text={h.bricks[placed[slot]]} index={placed[slot]} label={`Retirer ${h.bricks[placed[slot]]}`}
                      onClick={() => { touch(); setPlaced((old) => old.filter((_, i) => i !== slot)); }} />
                  ),
                )}
              </div>
              <div className="brick-box">
                {h.bricks.map((text, i) => (
                  <Brick key={i} text={text} index={i} disabled={placed.includes(i) || placed.length >= h.count}
                    className={reveal && !placed.includes(i) && text === h.target.split("-")[placed.length] ? "answer-glow" : ""}
                    onClick={() => {
                      touch();
                      setPlaced((old) => [...old, i]);
                      if (h.format === "briques") say(syllable(text));
                    }} />
                ))}
              </div>
            </>
          )}
          {h.kind === "number" && (
            <>
              <output aria-live="off" className="number-answer" aria-label="Ma réponse">{digits || "?"}</output>
              <div className="number-pad">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
                  <button key={d} aria-label={`Chiffre ${d}`} disabled={digits.length >= 2}
                    onClick={() => { touch(); setDigits((old) => old + d); }}>{d}</button>
                ))}
                <button aria-label="Effacer" onClick={() => { touch(); setDigits(""); }}>⌫</button>
              </div>
              {reveal && <p className="tiny-guide">Regarde : {h.feedback}</p>}
            </>
          )}
          {h.kind === "beads" && <BeadTray count={beads} onChange={(n) => { touch(); setBeads(n); }} />}
          {h.kind === "tens" && <TensBoard tens={blocks[0]} units={blocks[1]} onChange={(...next) => { touch(); setBlocks(next); }} />}
          {h.kind === "clap" && (
            <>
              <button className="drum" aria-label="Taper sur le tambour"
                onClick={() => { playSound("drum"); setMessage(""); setTaps((n) => Math.min(8, n + 1)); }}>🥁</button>
              <div className="clap-dots" aria-label={`${taps} coups`}>{Array.from({ length: taps }, (_, i) => <i key={i}>●</i>)}</div>
              <button className="trace-clear" onClick={() => setTaps(0)}>Recommencer</button>
              {reveal && <p className="tiny-guide">Regarde : {h.feedback}</p>}
            </>
          )}
          {h.kind === "paint" && (
            <PaintShelf paints={h.paints} chosen={pots} disabled={spinning} glow={reveal ? h.mix : []}
              onPick={(name) => {
                touch();
                say(name);
                setDisc({ turns: 0, colors: null });
                setPots((old) => (old.includes(name) ? old.filter((p) => p !== name) : [...old, name].slice(-2)));
              }} />
          )}
          {h.kind === "trace" && <TraceArea word={h.target} onTraced={setTraced} />}
          {message && <p className="self-check" role="status">{message}</p>}
          <button className="gentle-primary" disabled={saving || spinning || !complete} onClick={check}>
            {saving ? "Enregistrement…" : ["paint"].includes(h.kind) || ["disque", "pot"].includes(h.format) ? "Fais tourner et vérifie" : "Je vérifie"}
          </button>
        </div>
      )}
      {help ? (
        <p className="short-demo">💡 {h.demo}</p>
      ) : (
        <button className="show-again" onClick={showHelp}>💡 Un indice</button>
      )}
    </>
  );
}

function wrongHint(h, { pots, selected, value }) {
  if (h.kind === "paint" || h.format === "pot") {
    const made = mixOf(...(h.kind === "paint" ? pots : [h.mix[0], selected]));
    return made ? `Ton mélange donne ${some(made)}.` : "Joli mélange, mais ce n’est pas la couleur cherchée.";
  }
  if (h.format === "disque") return "Regarde le disque : quelle couleur vois-tu maintenant ?";
  if (h.kind === "clap") return "Écoute encore le mot, puis tape doucement.";
  if (["beads", "tens"].includes(h.kind)) return Number(value) < Number(h.target) ? "Il en manque." : "Il y en a trop.";
  if (h.kind === "number") return "Aide-toi des dessins, ou demande un indice.";
  if (h.kind === "bricks") return h.format === "ranger" ? "Cherche d’abord le plus petit." : "Écoute encore le premier morceau du mot.";
  return h.say ? "Écoute encore." : "Regarde bien toutes les réponses.";
}

function TraceArea({ word, onTraced }) {
  const [trace, setTrace] = useState([]);
  const drawing = useRef(false);
  const point = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    return `${Math.round(((e.clientX - box.left) * 360) / box.width)},${Math.round(((e.clientY - box.top) * 180) / box.height)}`;
  };
  return (
    <>
      <svg className="letter-trace" viewBox="0 0 360 180" role="img" aria-label={`Le mot ${word}, à suivre avec le doigt`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = true;
          const p = point(e);
          setTrace((old) => [...old, "|", p]);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const p = point(e);
          setTrace((old) => [...old.slice(-1499), p]);
          onTraced(true);
        }}
        onPointerUp={() => (drawing.current = false)}
        onPointerCancel={() => (drawing.current = false)}>
        <text x="180" y="115" textAnchor="middle" fontSize={Math.min(110, 520 / word.length)} fill="#d4aaa1">{word}</text>
        {trace.join(" ").split("|").filter(Boolean).map((points, i) => (
          <polyline key={i} points={points} fill="none" stroke="#7aa5b9" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <button className="trace-clear" onClick={() => { setTrace([]); onTraced(false); }}>Effacer le tracé</button>
      <button className="show-again" onClick={() => onTraced(true)}>J’ai essayé sur papier</button>
    </>
  );
}
