import React, { useState, useEffect, useRef } from "react";
import { X, Volume2, Check, RotateCcw } from "lucide-react";
import { DAILY_ID, dayKey } from "./daily.js";
import { foundationLabel } from "./foundations.js";
function Shape({ shape, color = "#6d9fba" }) {
  return (
    <span
      className={`simple-shape shape-${shape}`}
      style={{ "--shape-color": color }}
    />
  );
}
export function GentleHome({
  progress,
  onOpen,
  onParent,
  busy,
  status,
  pendingCount,
  warning,
  notice,
  children,
}) {
  const completed = new Set(
    progress.attempts
      .filter(
        (a) =>
          a.missionId === DAILY_ID &&
          a.day === dayKey() &&
          a.questionIds.length === 1,
      )
      .map((a) => a.questionIds[0]),
  );
  const level = progress.foundationLevel || 1;
  return (
    <main className="gentle-home">
      <header>
        <span className="gentle-brand">🌱 les petits explorateurs</span>
        <button className="gentle-parent" onClick={onParent}>
          Espace parent
        </button>
      </header>
      <section className="gentle-welcome">
        <span>Bonjour {progress.name}</span>
        <h1>Qu’as-tu envie d’essayer ?</h1>
        <p>Un petit atelier à la fois. Tu peux le refaire.</p>
      </section>
      <div className="gentle-choices">
        {["compter", "lettres", "observer"].map((theme, i) => (
          <button
            key={theme}
            disabled={busy}
            onClick={() => onOpen(theme)}
            className={`gentle-choice choice-${i}`}
          >
            <div className="choice-material" aria-hidden="true">
              {i === 0 ? (
                <span className="choice-beads">
                  <i />
                  <i />
                  <i />
                </span>
              ) : i === 1 ? (
                <span className="choice-letter">a</span>
              ) : (
                <span className="choice-colors">
                  <Shape shape="circle" color="#df796f" />
                  <Shape shape="circle" color="#e7bd60" />
                  <Shape shape="circle" color="#6e9fc2" />
                </span>
              )}
            </div>
            <strong>{foundationLabel(theme)}</strong>
            <small>
              {i === 0
                ? level === 1
                  ? "De 1 à 3"
                  : level === 2
                    ? "De 1 à 5"
                    : "De 1 à 10"
                : i === 1
                  ? level === 3
                    ? "Des petits mots"
                    : "Une lettre à la fois"
                  : level === 1
                    ? "Une couleur"
                    : level === 2
                      ? "Une forme"
                      : "Une couleur à trier"}
            </small>
          </button>
        ))}
      </div>
      {busy && (
        <p className="gentle-message" role="status">
          L’atelier arrive…
        </p>
      )}
      {status === "offline" && (
        <p className="gentle-message" role="alert">
          Le carnet se reconnecte.{" "}
          {pendingCount
            ? "Un atelier attend d’être enregistré. Garde cet appareil."
            : ""}
        </p>
      )}
      {warning && (
        <p className="gentle-message" role="alert">
          {warning}
        </p>
      )}
      {notice && (
        <p className="gentle-message" role="alert">
          {notice}
        </p>
      )}
      <footer>
        <span>
          {completed.size
            ? `${completed.size} petit${completed.size > 1 ? "s" : ""} atelier${completed.size > 1 ? "s" : ""} exploré${completed.size > 1 ? "s" : ""} aujourd’hui`
            : "Tu peux commencer où tu veux."}
        </span>
        <p>
          Un adulte peut t’accompagner avec des objets, des lettres et du
          papier.
        </p>
      </footer>
      {children}
    </main>
  );
}
export function GentleSession({ mission, onFinish, onClose }) {
  const q = mission.questions[0],
    material = q.hands;
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const el = dialog.current;
    el.showModal();
    return () => {
      el.close();
      previous?.focus();
      window.speechSynthesis?.cancel();
    };
  }, []);
  const [trace, setTrace] = useState([]),
    [tracing, setTracing] = useState(false);
  const tracePoint = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    return `${Math.round(((e.clientX - box.left) * 180) / box.width)},${Math.round(((e.clientY - box.top) * 180) / box.height)}`;
  };
  const [stage, setStage] = useState("show");
  const [placed, setPlaced] = useState(0),
    [selected, setSelected] = useState(null),
    [letters, setLetters] = useState([]),
    [picked, setPicked] = useState([]);
  const [tries, setTries] = useState(0),
    [helped, setHelped] = useState(false),
    [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false),
    [saved, setSaved] = useState(false),
    [durable, setDurable] = useState(true);
  const [confirmClose, setConfirmClose] = useState(false);
  const speak = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      stage === "show" ? material.demo : q.prompt,
    );
    u.lang = "fr-FR";
    u.rate = 0.8;
    window.speechSynthesis.speak(u);
  };
  const wordLetters = material.word?.split("").reverse();
  const value = () =>
    material.kind === "quantity"
      ? String(placed)
      : material.kind === "word"
        ? letters.map((i) => wordLetters[i]).join("")
        : material.kind === "sort"
          ? [...picked].sort((a, b) => a - b).join(",")
          : selected;
  const reset = () => {
    setPlaced(0);
    setSelected(null);
    setLetters([]);
    setPicked([]);
    setTries(0);
    setHelped(false);
    setMessage("");
    setTrace([]);
    setStage("show");
  };
  const check = async () => {
    if (saving) return;
    if (value() !== material.target) {
      setTries((n) => Math.min(50, n + 1));
      setMessage(
        material.kind === "quantity"
          ? placed < material.quantity
            ? "Il reste des places. Tu peux ajouter une bille."
            : "Il y a des billes en trop. Tu peux en retirer."
          : "Regarde le modèle. Tu peux essayer encore.",
      );
      return;
    }
    setSaving(true);
    const response = JSON.stringify({ value: value(), tries, helped });
    const attempt = {
      id: crypto.randomUUID(),
      missionId: DAILY_ID,
      date: new Date().toISOString(),
      day: mission.day,
      round: mission.round,
      questionIds: mission.questionIds,
      answers: [q.answer],
      responses: [response],
    };
    const result = await onFinish(attempt);
    setSaved(result.saved);
    setDurable(result.durable);
    setSaving(false);
    setStage("done");
  };
  const choose = (v) => {
    setSelected(v);
    setMessage("");
  };
  const model = (
    <div className="simple-model">
      {material.kind === "quantity" ? (
        <>
          <b>{material.quantity}</b>
          <div className="bead-line">
            {Array.from({ length: material.quantity }, (_, i) => (
              <span className="simple-bead" key={i} />
            ))}
          </div>
        </>
      ) : material.kind === "letter" ? (
        <>
          <svg
            className="letter-trace"
            viewBox="0 0 180 180"
            role="img"
            aria-label={`La lettre ${material.target}, à suivre avec le doigt`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setTracing(true);
              setTrace([tracePoint(e)]);
            }}
            onPointerMove={(e) => {
              if (tracing)
                setTrace((old) => [...old.slice(-499), tracePoint(e)]);
            }}
            onPointerUp={() => setTracing(false)}
            onPointerCancel={() => setTracing(false)}
          >
            <text
              x="90"
              y="134"
              textAnchor="middle"
              fontSize="150"
              fill="#d4aaa1"
            >
              {material.target}
            </text>
            <polyline
              points={trace.join(" ")}
              fill="none"
              stroke="#7aa5b9"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <button className="trace-clear" onClick={() => setTrace([])}>
            Effacer le tracé
          </button>
        </>
      ) : material.kind === "word" ? (
        <>
          <span className="word-picture">{material.symbol}</span>
          <span className="letter-model small-word">{material.word}</span>
        </>
      ) : material.kind === "shape" ? (
        <Shape shape={material.shape} />
      ) : (
        <Shape shape="circle" color={material.color} />
      )}
    </div>
  );
  return (
    <div className="gentle-overlay">
      <dialog
        ref={dialog}
        className="gentle-session"
        onCancel={(e) => {
          e.preventDefault();
          if (!saving) {
            if (stage === "done") onClose();
            else setConfirmClose(true);
          }
        }}
        role="dialog"
        aria-modal="true"
        aria-label={mission.title}
      >
        <button
          className="gentle-close"
          aria-label="Fermer l’atelier"
          disabled={saving}
          onClick={() => (stage === "done" ? onClose() : setConfirmClose(true))}
        >
          <X size={22} />
        </button>
        <span className="gentle-atelier-label">{mission.title}</span>
        {confirmClose ? (
          <>
            <h2>Faire une pause ?</h2>
            <p>Cet essai n’est pas encore enregistré.</p>
            <div className="gentle-actions">
              <button onClick={onClose}>Quitter l’atelier</button>
              <button className="strong" onClick={() => setConfirmClose(false)}>
                Continuer
              </button>
            </div>
          </>
        ) : stage === "done" ? (
          <>
            <div className="done-sprout">🌱</div>
            <h2>Tu as terminé cet atelier.</h2>
            <p>Tu as pris le temps d’essayer.</p>
            <p className="gentle-save" role="status">
              {saved
                ? "Ton atelier est enregistré."
                : durable
                  ? "Ton atelier est gardé sur cet appareil, en attendant la connexion."
                  : "Garde cette page ouverte et demande à un adulte de rétablir la connexion."}
            </p>
            <div className="real-world">
              <strong>Avec un adulte, loin de l’écran</strong>
              <p>{material.offline}</p>
            </div>
            <div className="gentle-actions">
              <button onClick={reset}>
                <RotateCcw size={16} /> Recommencer
              </button>
              <button className="strong" onClick={onClose}>
                Choisir un autre atelier
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>{stage === "show" ? "Regarde, je te montre." : q.prompt}</h2>
            <button className="gentle-listen" onClick={speak}>
              <Volume2 size={23} /> Écouter
            </button>
            {stage === "show" ? (
              <>
                {model}
                <p className="short-demo">{material.demo}</p>
                <button
                  className="gentle-primary"
                  onClick={() => {
                    setStage("try");
                    setMessage("");
                  }}
                >
                  À moi d’essayer
                </button>
              </>
            ) : (
              <>
                {material.kind === "quantity" ? (
                  <>
                    <div className="quantity-label">{material.quantity}</div>
                    <div className="quantity-tray" aria-label="Ton plateau">
                      {Array.from(
                        { length: Math.max(material.quantity, placed) },
                        (_, i) => (
                          <button
                            key={i}
                            disabled={i >= placed}
                            onClick={() => {
                              setPlaced((n) => n - 1);
                              setMessage("");
                            }}
                            aria-label={
                              i < placed
                                ? `Retirer la bille ${i + 1}`
                                : `Place vide ${i + 1}`
                            }
                            className={`${i < placed ? "filled" : "empty"} ${i >= material.quantity ? "excess" : ""}`}
                          >
                            {i < placed && <span className="simple-bead" />}
                          </button>
                        ),
                      )}
                    </div>
                    <button
                      className="add-bead"
                      disabled={placed >= 10}
                      onClick={() => {
                        setPlaced((n) => n + 1);
                        setMessage("");
                      }}
                    >
                      <span className="simple-bead" /> Ajouter une bille
                    </button>
                    <p className="tiny-guide">
                      Touche une bille du plateau pour la retirer.
                    </p>
                  </>
                ) : material.kind === "word" ? (
                  <>
                    <div className="word-picture">{material.symbol}</div>
                    <span className="letter-model small-word">
                      {material.word}
                    </span>
                    <div className="word-slots" aria-label="Ton petit mot">
                      {Array.from({ length: material.word.length }, (_, j) => (
                        <button
                          key={j}
                          disabled={letters[j] === undefined}
                          onClick={() => setLetters((old) => old.slice(0, j))}
                        >
                          {letters[j] === undefined
                            ? ""
                            : wordLetters[letters[j]]}
                        </button>
                      ))}
                    </div>
                    <div className="gentle-word-bank">
                      {wordLetters.map((l, i) => (
                        <button
                          key={i}
                          disabled={letters.includes(i)}
                          onClick={() => {
                            setLetters((old) => [...old, i]);
                            setMessage("");
                          }}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </>
                ) : material.kind === "sort" ? (
                  <>
                    <div className="color-reference">
                      <Shape shape="circle" color={material.color} />
                    </div>
                    <div className="material-options">
                      {material.items.map((color, i) => (
                        <button
                          key={i}
                          aria-label={`Bille ${i + 1}`}
                          aria-pressed={picked.includes(i)}
                          onClick={() => {
                            setPicked((old) =>
                              old.includes(i)
                                ? old.filter((n) => n !== i)
                                : [...old, i],
                            );
                            setMessage("");
                          }}
                        >
                          <Shape shape="circle" color={color} />
                          {picked.includes(i) && <Check size={20} />}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="match-reference">
                      {material.kind === "letter" ? (
                        <b>{material.target}</b>
                      ) : material.kind === "shape" ? (
                        <Shape shape={material.shape} />
                      ) : (
                        <Shape shape="circle" color={material.color} />
                      )}
                    </div>
                    <div className="material-options">
                      {material.choices.map((c, i) => {
                        const v = typeof c === "string" ? c : c.value;
                        return (
                          <button
                            key={i}
                            aria-pressed={selected === v}
                            aria-label={
                              material.kind === "letter"
                                ? `Lettre ${v}`
                                : material.kind === "shape"
                                  ? `Forme ${c.label}`
                                  : `Couleur ${v}`
                            }
                            onClick={() => choose(v)}
                          >
                            {material.kind === "letter" ? (
                              v
                            ) : material.kind === "shape" ? (
                              <Shape shape={v} />
                            ) : (
                              <Shape shape="circle" color={c.color} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {message && (
                  <p className="self-check" role="status">
                    {message}
                  </p>
                )}
                <button
                  className="gentle-primary"
                  disabled={saving}
                  onClick={check}
                >
                  {saving ? "Enregistrement…" : "Je regarde si cela correspond"}
                </button>
                <button
                  className="show-again"
                  onClick={() => {
                    setHelped(true);
                    setStage("show");
                  }}
                >
                  Montre-moi encore
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
