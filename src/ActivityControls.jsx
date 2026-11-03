import React, { useState } from "react";
import { ArrowRight, RotateCcw, Lightbulb } from "lucide-react";
import { answerForResponse } from "./responses.js";
export function ScienceLesson({ lesson, ready, onReady }) {
  const [active, setActive] = useState(false);
  const lab = lesson.lab;
  const controls = {
    shadow: ["Éteindre la lampe", "Allumer la lampe"],
    float: ["Essayer le caillou", "Essayer le bouchon"],
    magnet: ["Essayer le plastique", "Essayer le trombone"],
    ice: ["Au congélateur", "Dans une pièce chaude"],
    plant: ["Sans eau", "Avec de l’eau"],
    wind: ["Arrêter le vent", "Souffler du vent"],
  };
  const scene = {
    shadow: active ? "🌳" : "🌳",
    float: active ? "🪵" : "🪨",
    magnet: active ? "📎" : "🟦",
    ice: active ? "💧" : "🧊",
    plant: active ? "🌿" : "🥀",
    wind: active ? "🎏" : "🎏",
  };
  const observation = {
    shadow: active
      ? "La lampe éclaire l’arbre. Une ombre se forme derrière lui."
      : "La lampe est éteinte : aucune ombre n’est produite par cette lampe.",
    float: active
      ? "Le bouchon de liège reste à la surface."
      : "Le caillou descend au fond.",
    magnet: active
      ? "Le trombone en acier se rapproche de l’aimant."
      : "Le cube en plastique n’est pas attiré.",
    ice: active
      ? "Après un temps suffisant dans une pièce chaude, le glaçon a fondu."
      : "Au congélateur, l’eau reste sous forme de glace.",
    plant: active
      ? "Après plusieurs jours : la plante arrosée reste en bonne santé."
      : "Après plusieurs jours sans eau : la plante se fane.",
    wind: active
      ? "Le vent pousse la manche à air."
      : "Sans vent, la manche à air retombe.",
  };
  return (
    <section
      className="lesson-card"
      aria-label={lab ? "Le petit laboratoire" : "L’histoire à lire"}
    >
      <div className="lesson-label">
        {lab ? "🔬 JE DÉCOUVRE ET J’OBSERVE" : "📖 MON PETIT RÉCIT"}
      </div>
      <h4>{lesson.title}</h4>
      <p className="lesson-text">{lesson.text}</p>
      {lab && (
        <>
          <div
            className={`science-scene lab-${lab} ${active ? "active" : ""}`}
            role="img"
            aria-label={observation[lab]}
          >
            <span className="lab-source">
              {lab === "shadow"
                ? active
                  ? "💡"
                  : "🔦"
                : lab === "magnet"
                  ? "🧲"
                  : lab === "wind"
                    ? active
                      ? "💨"
                      : "☁️"
                    : ""}
            </span>
            <span className="lab-object">
              {lab === "float" && active ? (
                <span className="cork-drawing" />
              ) : (
                scene[lab]
              )}
            </span>
            <span className="lab-shadow" />
            <span className="lab-water" />
            <span className="simulation-label">
              Illustration ·{" "}
              {["plant", "ice"].includes(lab)
                ? "du temps a passé"
                : "observe ce qui change"}
            </span>
          </div>
          <div className="lab-controls">
            {controls[lab].map((label, i) => (
              <button
                type="button"
                key={label}
                aria-pressed={active === Boolean(i)}
                onClick={() => setActive(Boolean(i))}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="lab-observation" aria-live="polite">
            {observation[lab]}
          </p>
          {!ready && (
            <button className="button primary" onClick={onReady}>
              J’ai observé, à moi de jouer <ArrowRight size={17} />
            </button>
          )}
        </>
      )}
    </section>
  );
}
export function SharingBoard({ art }) {
  const [assignments, setAssignments] = useState(Array(art.count).fill(-1));
  const [basket, setBasket] = useState(0);
  return (
    <div className="sharing-board">
      <p>Choisis un panier, puis touche une cerise pour la distribuer.</p>
      <div className="fruit-supply">
        {assignments.map((assigned, i) => (
          <button
            key={i}
            disabled={assigned !== -1}
            aria-label={`Cerise ${i + 1}`}
            onClick={() =>
              setAssignments((old) => old.map((n, j) => (j === i ? basket : n)))
            }
          >
            {assigned === -1 ? art.symbol : "✓"}
          </button>
        ))}
      </div>
      <div className="sharing-baskets">
        {Array.from({ length: art.baskets }, (_, i) => (
          <button
            key={i}
            className={basket === i ? "selected" : ""}
            aria-pressed={basket === i}
            onClick={() => setBasket(i)}
          >
            <b>🧺 Ami {i + 1}</b>
            <span>
              {assignments
                .filter((n) => n === i)
                .map((_, j) => (
                  <i key={j}>{art.symbol}</i>
                ))}
            </span>
            <small>{assignments.filter((n) => n === i).length} cerise(s)</small>
          </button>
        ))}
      </div>
      <button
        className="text-button"
        onClick={() => setAssignments(Array(art.count).fill(-1))}
      >
        <RotateCcw size={14} /> Recommencer le partage
      </button>
    </div>
  );
}
export function ActivityAnswer({ question: q, selected, onAnswer }) {
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState([]);
  const [hint, setHint] = useState(false);
  const disabled = selected !== null;
  if (q.mode === "order") {
    const sentence = chosen.map((i) => q.words[i]).join(" ");
    return (
      <section className="sentence-builder">
        <p>
          Touche les mots dans l’ordre. Tu peux retirer le dernier mot pour
          recommencer.
        </p>
        <div
          className="sentence-tray"
          aria-label="Ta phrase reconstruite"
          aria-live="polite"
        >
          {chosen.length ? (
            chosen.map((i, j) => (
              <button
                key={j}
                disabled={disabled}
                onClick={() => setChosen((old) => old.slice(0, j))}
              >
                {q.words[i]}
              </button>
            ))
          ) : (
            <span>Ta phrase se construit ici…</span>
          )}
        </div>
        <div className="word-bank">
          {q.words.map((word, i) => (
            <button
              key={i}
              disabled={disabled || chosen.includes(i)}
              onClick={() => setChosen((old) => [...old, i])}
            >
              {word}
            </button>
          ))}
        </div>
        {!disabled && (
          <button
            className="button primary"
            disabled={chosen.length !== q.words.length}
            onClick={() => onAnswer(answerForResponse(q, sentence), sentence)}
          >
            Vérifier ma phrase <ArrowRight size={17} />
          </button>
        )}
        {q.hint && (
          <button
            className="text-button activity-hint"
            onClick={() => setHint(!hint)}
          >
            <Lightbulb size={15} /> Un petit indice
          </button>
        )}
        {hint && <p className="hint-text">{q.hint}</p>}
      </section>
    );
  }
  return (
    <form
      className={`written-answer ${q.mode === "creative" ? "creative-answer" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && text.trim())
          onAnswer(answerForResponse(q, text.trim()), text.trim());
      }}
    >
      {q.model && (
        <div className="copy-model">
          <span>Mon modèle</span>
          <strong>{q.model}</strong>
        </div>
      )}
      {q.starter && (
        <p className="writing-starter">
          Tu peux commencer par : <strong>{q.starter}</strong>
        </p>
      )}
      <label htmlFor="activity-response">
        {q.mode === "creative"
          ? "Ta phrase"
          : q.inputKind === "number"
            ? "Ta réponse"
            : "Le mot que tu écris"}
      </label>
      {q.mode === "creative" ? (
        <textarea
          id="activity-response"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={240}
          disabled={disabled}
          rows={3}
          placeholder="Une petite phrase suffit…"
        />
      ) : (
        <input
          id="activity-response"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
          maxLength={q.inputKind === "number" ? 3 : 40}
          inputMode={q.inputKind === "number" ? "numeric" : "text"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={q.inputKind === "number" ? "?" : "À toi d’écrire…"}
        />
      )}
      {q.mode === "creative" && (
        <p className="writing-note">
          Tu peux écrire toi-même ou dicter à un adulte. Ta phrase sera gardée
          pour la relire ensemble.
        </p>
      )}
      {!disabled && (
        <button
          className="button primary"
          type="submit"
          disabled={!text.trim()}
        >
          {q.mode === "creative" ? "J’ai terminé" : "Vérifier ma réponse"}{" "}
          <ArrowRight size={17} />
        </button>
      )}
      {q.hint && (
        <button
          type="button"
          className="text-button activity-hint"
          onClick={() => setHint(!hint)}
        >
          <Lightbulb size={15} /> Un petit indice
        </button>
      )}
      {hint && <p className="hint-text">{q.hint}</p>}
    </form>
  );
}
