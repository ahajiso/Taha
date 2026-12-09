import React, { useState, useEffect, useRef } from "react";
import { X, Volume2, Check, RotateCcw } from "lucide-react";
import { DAILY_ID, dayKey } from "./daily.js";
import {
  ISLANDS,
  Mascot,
  Confetti,
  Gems,
  playSound,
  say,
  cheer,
  retry,
  isMuted,
  setMuted,
  completedToday,
  earnedStickers,
} from "./fun.jsx";
import {
  createJourneyPlan,
  diversifyJourneyPlan,
  todayJourneyPlan,
  journeyThemePlan,
} from "./foundations.js";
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
  const completed = completedToday(progress.attempts, dayKey());
  const level = progress.foundationLevel || 1;
  const generated = createJourneyPlan(dayKey(), level);
  const today = diversifyJourneyPlan(todayJourneyPlan(progress.dailyPlans?.find(p => p.day === generated.day && p.round === generated.round), generated), progress.attempts);
  const [muted, setMute] = useState(isMuted);
  const counts = Object.fromEntries(
    Object.keys(ISLANDS).map((theme) => [
      theme,
      journeyThemePlan(today, theme).questionIds.filter((id) => completed.has(id)).length,
    ]),
  );
  const gems = Object.values(counts).reduce((a, b) => a + b, 0);
  const chestOpen = gems >= 18;
  const stickers = earnedStickers(progress);
  const hello =
    gems === 0
      ? "Choisis une île pour gagner des gemmes !"
      : chestOpen
        ? "Le coffre est ouvert ! Tu as exploré les trois îles aujourd’hui."
        : `Tu as déjà ${gems} gemme${gems > 1 ? "s" : ""}. Encore ${18 - gems} pour ouvrir le coffre !`;
  return (
    <main className="gentle-home island-home">
      <header>
        <span className="gentle-brand">🌱 les petits explorateurs</span>
        <span className="home-tools">
          <button
            className="gentle-parent sound-toggle"
            aria-pressed={!muted}
            aria-label={muted ? "Remettre les sons" : "Couper les sons"}
            onClick={() => {
              setMuted(!muted);
              setMute(!muted);
            }}
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <button className="gentle-parent" onClick={onParent}>
            Espace parent
          </button>
        </span>
      </header>
      <section className="gentle-welcome">
        <span>Bonjour {progress.name}</span>
        <Mascot message={hello} mood={chestOpen ? "happy" : "calm"} />
        <h1>Où partons-nous aujourd’hui ?</h1>
      </section>
      <div className="gentle-choices">
        {Object.entries(ISLANDS).map(([theme, island], i) => (
          <button
            key={theme}
            disabled={busy}
            onClick={() => {
              playSound("tap");
              onOpen(theme);
            }}
            className={`gentle-choice island-card choice-${i} ${counts[theme] >= 6 ? "island-done" : ""}`}
            style={{ "--island": island.color }}
          >
            <span className="island-emoji" aria-hidden="true">
              {island.emoji}
            </span>
            <strong>{island.name}</strong>
            <small>
              {i === 0
                ? "Dizaines, bataille de nombres, calcul et problèmes"
                : i === 1
                  ? "Chasse aux sons, syllabes et mots"
                  : "Temps, corps, animaux, matière et objets"}
            </small>
            <Gems filled={counts[theme]} gem={island.gem} />
            <span className="journey-card-progress">
              {counts[theme]} / 6 étapes{counts[theme] >= 6 ? " · île explorée ! 🎉" : ""}
            </span>
          </button>
        ))}
      </div>
      <section className="treasure" aria-label="Coffre et album">
        <div className={`chest ${chestOpen ? "chest-open" : ""}`}>
          <span aria-hidden="true">{chestOpen ? "🎁" : "🧰"}</span>
          <div>
            <strong>Le coffre du jour</strong>
            <progress max="18" value={gems} />
            <small>{gems} / 18 gemmes</small>
          </div>
        </div>
        <div className="album">
          <strong>Mon album</strong>
          {stickers.length ? (
            <span className="stickers">
              {stickers.slice(-12).map((s) => (
                <i key={`${s.day}-${s.theme}`} title={`${ISLANDS[s.theme].name}, ${s.day}`}>
                  {s.emoji}
                </i>
              ))}
            </span>
          ) : (
            <small>Termine une île pour gagner ton premier autocollant.</small>
          )}
          {stickers.length > 0 && (
            <small>
              {stickers.length} autocollant{stickers.length > 1 ? "s" : ""}
            </small>
          )}
        </div>
      </section>
      {busy && (
        <p className="gentle-message" role="status">
          Le bateau arrive sur l’île…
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
        <p>
          Un adulte peut t’accompagner avec des objets, des lettres et du
          papier. Chaque étape propose une activité loin de l’écran.
        </p>
      </footer>
      {children}
    </main>
  );
}
export function GentleSession({ mission, onFinish, onClose, attempts = [] }) {
  const [index, setIndex] = useState(() => {
    const first = mission.questionIds.findIndex(
      (id) =>
        !attempts.some(
          (a) =>
            a.day === mission.day &&
            a.round === mission.round &&
            a.questionIds?.includes(id),
        ),
    );
    return Math.max(0, first);
  });
  const q = mission.questions[index],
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
  const [paperTrace, setPaperTrace] = useState(false);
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
  // Each new step or stage starts at the top of the dialog (useful on small screens).
  useEffect(() => {
    const el = dialog.current;
    el?.scrollTo?.(0, 0);
    el?.firstElementChild?.scrollIntoView?.({ block: "nearest" });
  }, [index, stage]);
  const speak = () => say(stage === "show" ? material.demo : q.prompt);
  const [taps, setTaps] = useState(0);
  const [tens, setTens] = useState(0),
    [units, setUnits] = useState(0);
  const wordLetters = material.word?.split("").reverse();
  const value = () =>
    ["quantity", "story"].includes(material.kind)
      ? String(placed)
      : material.kind === "tens"
        ? String(tens * 10 + units)
        : material.kind === "clap"
          ? String(taps)
      : material.kind === "word"
        ? letters.map((i) => wordLetters[i]).join("")
        : material.kind === "sort"
          ? [...picked].sort((a, b) => a - b).join(",")
          : material.kind === "trace"
            ? trace.length > 2 || paperTrace
              ? material.target
              : ""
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
    setPaperTrace(false);
    setTracing(false);
    setTaps(0);
    setTens(0);
    setUnits(0);
    setStage("show");
  };
  const check = async () => {
    if (saving) return;
    if (value() !== material.target) {
      playSound("oops");
      setTries((n) => Math.min(50, n + 1));
      setMessage(
        retry(tries) + " " + (material.kind === "tens"
          ? tens * 10 + units < material.quantity
            ? "Il en manque. Compte tes paquets de dix, puis tes cubes."
            : "Il y en a trop. Touche un paquet ou un cube pour l’enlever."
          : material.kind === "clap"
            ? "Écoute encore le mot et tape doucement à chaque morceau. Tu peux recommencer."
            : material.kind === "story"
          ? "Reprends l’histoire : compte ce qui arrive ou ce qui reste. Tu peux modifier ton panier."
          : material.kind === "trace"
            ? "Suis les lettres avec ton doigt, ou demande à un adulte de te montrer."
            : material.kind === "quantity"
              ? placed < material.quantity
                ? "Il reste des places. Tu peux ajouter une bille."
                : "Il y a des billes en trop. Tu peux en retirer."
              : "Regarde le modèle. Tu peux essayer encore."),
      );
      return;
    }
    playSound(index === mission.questions.length - 1 ? "fanfare" : "success");
    setSaving(true);
    const response = JSON.stringify({ value: value(), tries, helped });
    const attempt = {
      id: crypto.randomUUID(),
      missionId: DAILY_ID,
      date: new Date().toISOString(),
      day: mission.day,
      round: mission.round,
      questionIds: [q.id],
      answers: [q.answer],
      responses: [response],
    };
    const result = await onFinish(attempt);
    setSaved(result.saved);
    setDurable(result.durable);
    setSaving(false);
    setStage("done");
  };
  const choose = (v, spoken) => {
    setSelected(v);
    setMessage("");
    if (spoken) say(spoken);
    else playSound("tap");
  };
  const tensModel = (d, u, remove) => (
    <div className="tens-board">
      <div className="tens-column">
        <span>dizaines</span>
        <div className="tens-items">
          {Array.from({ length: d }, (_, i) => (
            <button key={i} className="ten-bar" disabled={!remove}
              aria-label={`Paquet de dix ${i + 1}`}
              onClick={() => remove?.("d")}>
              {Array.from({ length: 10 }, (_, j) => <i key={j} />)}
            </button>
          ))}
        </div>
        <b>{d}</b>
      </div>
      <div className="tens-column">
        <span>unités</span>
        <div className="tens-items">
          {Array.from({ length: u }, (_, i) => (
            <button key={i} className="unit-cube" disabled={!remove}
              aria-label={`Cube ${i + 1}`}
              onClick={() => remove?.("u")} />
          ))}
        </div>
        <b>{u}</b>
      </div>
    </div>
  );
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
      ) : ["letter", "trace"].includes(material.kind) ? (
        <>
          <svg
            className="letter-trace"
            viewBox="0 0 180 180"
            role="img"
            aria-label={`${material.kind === "trace" ? "Le mot" : "La lettre"} ${material.target}, à suivre avec le doigt`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setTracing(true);
              const point = tracePoint(e);
              setTrace((old) => [...old, "|", point]);
            }}
            onPointerMove={(e) => {
              if (tracing) {
                const point = tracePoint(e);
                setTrace((old) => [...old.slice(-499), point]);
              }
            }}
            onPointerUp={() => setTracing(false)}
            onPointerCancel={() => setTracing(false)}
          >
            <text
              x="90"
              y="134"
              textAnchor="middle"
              fontSize={
                material.kind === "trace"
                  ? Math.min(70, 240 / material.word.length)
                  : 150
              }
              fill="#d4aaa1"
            >
              {material.target}
            </text>
            {trace
              .join(" ")
              .split("|")
              .filter(Boolean)
              .map((points, i) => (
                <polyline
                  key={i}
                  points={points}
                  fill="none"
                  stroke="#7aa5b9"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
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
      ) : material.kind === "tens" ? (
        <>
          <b className="big-number">{material.quantity}</b>
          {tensModel(Math.floor(material.quantity / 10), material.quantity % 10)}
        </>
      ) : material.kind === "clap" ? (
        <>
          <span className="discovery-picture" aria-hidden="true">{material.symbol}</span>
          <div className="clap-dots" aria-label={`${material.target} syllabes`}>
            {Array.from({ length: Number(material.target) }, (_, i) => <i key={i}>👏</i>)}
          </div>
        </>
      ) : ["match", "story"].includes(material.kind) ? (
        <>
          <span className="discovery-picture" aria-hidden="true">
            {material.symbol}
          </span>
          {material.display && <b className="match-display">{material.display}</b>}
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
        <span className="gentle-atelier-label">{material.title || mission.title}</span>
        <div
          className="journey-position"
          aria-label={`Étape ${index + 1} sur ${mission.questions.length}`}
        >
          <span>
            Étape {index + 1} sur {mission.questions.length}
          </span>
          <progress
            max={mission.questions.length}
            value={index + (stage === "done" ? 1 : 0)}
          />
        </div>
        {confirmClose ? (
          <>
            <h2>Faire une pause ?</h2>
            <p>
              Les étapes terminées sont conservées. Cet essai en cours n’est pas
              encore enregistré.
            </p>
            <div className="gentle-actions">
              <button onClick={onClose}>Quitter l’atelier</button>
              <button className="strong" onClick={() => setConfirmClose(false)}>
                Continuer
              </button>
            </div>
          </>
        ) : stage === "done" ? (
          <>
            <Confetti seed={index + 1} count={index === mission.questions.length - 1 ? 60 : 28} />
            <Mascot mood="happy" message={index === mission.questions.length - 1
              ? "Île explorée ! Un nouvel autocollant rejoint ton album !"
              : cheer(index + tries)} />
            <h2>
              {index === mission.questions.length - 1
                ? "Tu as terminé ce parcours !"
                : "Une gemme de plus !"}
            </h2>
            <p>
              {material.feedback ||
                "Tu as pris le temps d’essayer et d’observer."}
            </p>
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
              {material.objectif && (
                <small className="objective">Objectif CP : {material.objectif}</small>
              )}
            </div>
            <div className="gentle-actions">
              {index < mission.questions.length - 1 ? (
                <button
                  className="strong"
                  onClick={() => {
                    setIndex((n) => n + 1);
                    reset();
                  }}
                >
                  Étape suivante
                </button>
              ) : (
                <button
                  onClick={() => {
                    setIndex(0);
                    reset();
                  }}
                >
                  <RotateCcw size={16} /> Refaire le parcours
                </button>
              )}
              <button
                className={
                  index === mission.questions.length - 1 ? "strong" : ""
                }
                onClick={onClose}
              >
                {index === mission.questions.length - 1
                  ? "Choisir un autre atelier"
                  : "Faire une pause"}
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
                {["quantity", "story"].includes(material.kind) ? (
                  <>
                    {material.kind === "story" && (
                      <div className="story-scene">
                        <p>{q.prompt}</p>
                        <label>
                          Ma réponse
                          <input aria-label="Ma réponse" type="number" min="0" max="20" step="1"
                            value={placed} onChange={(e) => {
                              const n = Number(e.target.value);
                              if (Number.isInteger(n) && n >= 0 && n <= 20) {
                                setPlaced(n); setMessage("");
                              }
                            }} />
                        </label>
                        <div className="story-group">
                          <span>
                            {Array.from(
                              { length: material.initial },
                              (_, i) => (
                                <i key={i}>{material.symbol}</i>
                              ),
                            )}
                          </span>
                          <b>{material.operation === "plus" ? "+" : "−"}</b>
                          <span>
                            {Array.from({ length: material.change }, (_, i) => (
                              <i key={i}>{material.symbol}</i>
                            ))}
                          </span>
                          <b>= ?</b>
                        </div>
                      </div>
                    )}
                    <div className="quantity-label">
                      {material.kind === "story"
                        ? "Mon panier"
                        : material.quantity}
                    </div>
                    <div className="quantity-tray" aria-label="Ton plateau">
                      {Array.from(
                        {
                          length:
                            material.kind === "story"
                              ? Math.max(1, placed)
                              : Math.max(material.quantity, placed),
                        },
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
                                ? `Retirer ${material.kind === "story" ? "un objet" : "la bille"} ${i + 1}`
                                : `Place vide ${i + 1}`
                            }
                            className={`${i < placed ? "filled" : "empty"} ${material.kind !== "story" && i >= material.quantity ? "excess" : ""}`}
                          >
                            {i < placed &&
                              (material.kind === "story" ? (
                                <span className="basket-object">{material.symbol}</span>
                              ) : (
                                <span className="simple-bead" />
                              ))}
                          </button>
                        ),
                      )}
                    </div>
                    <button
                      className="add-bead"
                      disabled={placed >= 20}
                      onClick={() => {
                        setPlaced((n) => n + 1);
                        setMessage("");
                      }}
                    >
                      <span className="simple-bead" />{" "}
                      {material.kind === "story"
                        ? "Ajouter un objet"
                        : "Ajouter une bille"}
                    </button>
                    <p className="tiny-guide">
                      {material.kind === "story"
                        ? "Touche un objet pour le retirer. Tu peux aussi saisir ta réponse."
                        : "Touche une bille du plateau pour la retirer."}
                    </p>
                  </>
                ) : material.kind === "tens" ? (
                  <>
                    <b className="big-number">{material.quantity}</b>
                    {tensModel(tens, units, (what) => {
                      playSound("tap");
                      setMessage("");
                      if (what === "d") setTens((n) => Math.max(0, n - 1));
                      else setUnits((n) => Math.max(0, n - 1));
                    })}
                    <div className="tens-actions">
                      <button className="add-bead" disabled={tens >= 9}
                        onClick={() => { playSound("tap"); setTens((n) => n + 1); setMessage(""); }}>
                        ➕ Un paquet de dix
                      </button>
                      <button className="add-bead" disabled={units >= 19}
                        onClick={() => { playSound("tap"); setUnits((n) => n + 1); setMessage(""); }}>
                        ➕ Un cube
                      </button>
                    </div>
                    <p className="tiny-guide">Touche un paquet ou un cube pour l’enlever.</p>
                  </>
                ) : material.kind === "clap" ? (
                  <>
                    <span className="discovery-picture" aria-hidden="true">{material.symbol}</span>
                    <button className="show-again" onClick={() => say(material.say, 0.6)}>
                      <Volume2 size={18} /> Écouter « {material.say} »
                    </button>
                    <button className="drum" aria-label="Taper sur le tambour"
                      onClick={() => { playSound("drum"); setTaps((n) => Math.min(8, n + 1)); setMessage(""); }}>
                      🥁
                    </button>
                    <div className="clap-dots" aria-label={`${taps} coups`}>
                      {Array.from({ length: taps }, (_, i) => <i key={i}>●</i>)}
                    </div>
                    <button className="trace-clear" onClick={() => setTaps(0)}>Recommencer</button>
                  </>
                ) : material.kind === "trace" ? (
                  <>
                    {model}
                    <p className="tiny-guide">
                      Suis les lettres, ou essaie sur une feuille avec un
                      adulte. Ce tracé est libre et n’est pas noté.
                    </p>
                    <button
                      className="show-again"
                      aria-pressed={paperTrace}
                      onClick={() => setPaperTrace(true)}
                    >
                      J’ai essayé sur papier
                    </button>
                  </>
                ) : material.kind === "match" ? (
                  <>
                    <span className="discovery-picture" aria-hidden="true">
                      {material.symbol}
                    </span>
                    {material.display && <b className="match-display">{material.display}</b>}
                    {material.say && (
                      <button className="show-again" onClick={() => say(material.say, 0.6)}>
                        <Volume2 size={18} /> Écouter le mot
                      </button>
                    )}
                    <div className={`material-options match-options ${material.choices.some((c) => c.symbol) ? "" : "text-choices"}`}>
                      {material.choices.map((c) => (
                        <button
                          key={c.value}
                          aria-pressed={selected === c.value}
                          onClick={() => choose(c.value, c.say)}
                        >
                          <span aria-hidden="true">{c.symbol}</span>
                          <strong>{c.label}</strong>
                        </button>
                      ))}
                    </div>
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
                          disabled={
                            letters.includes(i) ||
                            letters.length >= material.word.length
                          }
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
