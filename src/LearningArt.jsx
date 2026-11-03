import React, { useState } from "react";
import { Check, Sparkles, Leaf, ArrowRight } from "lucide-react";
import { DAILY_ID, dayKey, dailyHistory } from "./daily.js";
export function LearningArt({ question }) {
  const art = question.art;
  const [touched, setTouched] = useState([]);
  if (!art) return null;
  const toggle = (i) =>
    setTouched((old) =>
      old.includes(i) ? old.filter((v) => v !== i) : [...old, i],
    );
  if (["count", "addition", "subtraction"].includes(art.type)) {
    const size =
      art.type === "count"
        ? art.count
        : art.type === "addition"
          ? art.a + art.b
          : art.a;
    const removed = art.type === "subtraction" ? art.b : 0;
    return (
      <div className="learning-art counting-art">
        <div className="counting-objects">
          {Array.from({ length: size }, (_, i) => (
            <React.Fragment key={i}>
              {art.type === "addition" && i === art.a && (
                <span className="object-plus">+</span>
              )}
              <button
                className={`count-object ${i >= size - removed ? "removed" : ""} ${touched.includes(i) ? "counted" : ""}`}
                disabled={i >= size - removed}
                onClick={() => toggle(i)}
                aria-label={`${{ "🍎": "Pomme", "🌰": "Noisette", "🐟": "Poisson", "🌷": "Fleur", "🎈": "Ballon", "🪙": "Pièce" }[art.symbol] || "Objet"} ${i + 1}${touched.includes(i) ? ", comptée" : ""}`}
                aria-pressed={touched.includes(i)}
              >
                <span aria-hidden="true">{art.symbol}</span>
                {touched.includes(i) && <b>{touched.indexOf(i) + 1}</b>}
              </button>
            </React.Fragment>
          ))}
        </div>
        <p className="count-helper">
          {touched.length
            ? `${touched.length} objet${touched.length > 1 ? "s" : ""} compté${touched.length > 1 ? "s" : ""}`
            : "Touche les objets pour les compter !"}
        </p>
      </div>
    );
  }
  if (art.type === "syllables")
    return (
      <div className="learning-art syllable-art">
        <span className="art-spark">✧</span>
        {art.values.map((v, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="syllable-plus">+</span>}
            <span className={`syllable piece-${i}`}>{v}</span>
          </React.Fragment>
        ))}
        <span className="art-spark">✧</span>
      </div>
    );
  if (art.type === "pattern")
    return (
      <div className="learning-art pattern-art">
        {art.values.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
        <span className="pattern-question">?</span>
      </div>
    );
  if (art.type === "numbers")
    return (
      <div className="learning-art number-art">
        {art.values.map((v, i) => (
          <span className={`number-block block-${i}`} key={i}>
            {v}
          </span>
        ))}
      </div>
    );
  return (
    <div className={`learning-art ${art.type}-art`}>
      <span className="art-cloud cloud-one" />
      <span className="art-cloud cloud-two" />
      {art.symbol && (
        <span
          className="picture-symbol"
          role="img"
          aria-label={
            art.type === "picture"
              ? question.options[question.answer]
              : undefined
          }
        >
          {art.symbol}
        </span>
      )}
      {art.value && <span className="art-value">{art.value}</span>}
      <span className="picture-ground" />
      <span className="art-star star-one">✦</span>
      <span className="art-star star-two">✧</span>
    </div>
  );
}
function AdventureMap({ completed }) {
  return (
    <svg viewBox="0 0 420 255" className="adventure-map" aria-hidden="true">
      <defs>
        <linearGradient id="hill" x2="1" y2="1">
          <stop stopColor="#d1e9a4" />
          <stop offset="1" stopColor="#8ac2a1" />
        </linearGradient>
      </defs>
      <circle cx="350" cy="47" r="25" fill="#ffdb7d" />
      <path d="M0 181Q70 65 174 157Q285 38 420 149V255H0Z" fill="url(#hill)" />
      <path d="M-20 240Q70 137 174 206Q293 104 440 217V255H0Z" fill="#6ba68b" />
      <path
        d="M52 236C52 175 216 238 191 155S340 156 331 76"
        stroke="#faf0c1"
        strokeWidth="17"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M52 236C52 175 216 238 191 155S340 156 331 76"
        stroke="#d3b97e"
        strokeWidth="2"
        strokeDasharray="4 7"
        fill="none"
      />
      {[
        [74, 208],
        [167, 200],
        [200, 142],
        [328, 108],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle
            cx={x}
            cy={y}
            r="19"
            fill={completed ? "#fff0b4" : "#fffdf4"}
            stroke="#e3c285"
            strokeWidth="2"
          />
          <text x={x} y={y + 7} textAnchor="middle" fontSize="22">
            {completed ? "🌼" : ["📖", "🍎", "🌱", "⭐"][i]}
          </text>
        </g>
      ))}
      <text x="297" y="65" fontSize="46">
        🦊
      </text>
      <text x="20" y="166" fontSize="42">
        🌳
      </text>
      <text x="359" y="214" fontSize="42">
        🌲
      </text>
      <text x="251" y="239" fontSize="25">
        🌸
      </text>
      <text x="100" y="120" fontSize="24">
        🦋
      </text>
    </svg>
  );
}
export function DailyAdventure({ name, attempts, onStart, busy }) {
  const today = dayKey();
  const done = attempts.some(
    (a) => a.missionId === DAILY_ID && a.day === today && a.round === 0,
  );
  const week = dailyHistory(attempts, today);
  return (
    <section
      className={`daily-adventure ${done ? "day-completed" : ""}`}
      aria-labelledby="daily-title"
    >
      <div className="daily-copy">
        <span className="daily-kicker">
          <Sparkles size={15} /> UNE NOUVELLE AVENTURE CHAQUE JOUR
        </span>
        <h2 id="daily-title">
          {done ? (
            <>
              Bravo {name},<br />
              ton jardin grandit !
            </>
          ) : (
            <>
              Un petit voyage,
              <br />
              <em>plein de découvertes !</em>
            </>
          )}
        </h2>
        <p>
          {done
            ? "Ton aventure du jour est terminée. Reviens demain pour un nouveau voyage, ou joue encore un peu."
            : "8 défis pour résoudre, lire, écrire et observer. Renard t’accompagne, une découverte à la fois."}
        </p>
        <div className="daily-pills">
          <span>📖 Je lis</span>
          <span>🍎 Je compte</span>
          <span>✏️ J’écris</span>
          <span>🔬 J’observe</span>
        </div>
        <button
          className="button daily-play"
          disabled={busy}
          onClick={() => onStart(done)}
        >
          {busy
            ? "On prépare ton aventure…"
            : done
              ? "Encore une petite aventure"
              : "Jouer ma séance du jour"}
          <ArrowRight size={21} />
        </button>
        <span className="daily-reassurance">
          {done ? (
            <>
              <Check size={15} /> Séance du jour accomplie
            </>
          ) : (
            <>
              <Leaf size={15} /> Environ 10 à 15 minutes, sans chronomètre
            </>
          )}
        </span>
      </div>
      <div className="daily-map-area">
        <div className="map-sticker">
          Mon jardin du CP <span>✦</span>
        </div>
        <AdventureMap completed={done} />
      </div>
      <div className="daily-week">
        <span>Mes petits pas</span>
        {week.map(({ day, done }) => (
          <div
            className={`week-day ${done ? "done" : ""} ${day === today ? "today" : ""}`}
            key={day}
            aria-label={`${new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(day))} : ${done ? "séance terminée" : "pas de séance terminée"}`}
          >
            <span>
              {new Intl.DateTimeFormat("fr-FR", {
                weekday: "short",
                timeZone: "UTC",
              })
                .format(new Date(day))
                .slice(0, 3)}
            </span>
            <b>{done ? "🌼" : day === today ? "🦊" : "·"}</b>
          </div>
        ))}
        <small>Chaque petit pas compte.</small>
      </div>
    </section>
  );
}
export function QuestPath({ index, length }) {
  return (
    <div className="quest-path" aria-label={`Étape ${index + 1} sur ${length}`}>
      {Array.from({ length }, (_, i) => (
        <span
          key={i}
          className={i < index ? "passed" : i === index ? "current" : ""}
        >
          {i < index ? <Check size={14} /> : i === index ? "🦊" : i + 1}
        </span>
      ))}
    </div>
  );
}
