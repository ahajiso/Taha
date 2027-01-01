import React, { useState } from "react";
import { dayKey } from "./daily.js";
import {
  ISLANDS,
  Buddy,
  Gems,
  playSound,
  isMuted,
  setMuted,
  completedToday,
  earnedStickers,
} from "./fun.jsx";
import { FRIENDS } from "./aventures.js";
import { hush, unlockVoice } from "./voix.js";
import { DayObject, Shelf } from "./construction.jsx";
import { dayBefore, dayBoxes } from "./constructions.js";
import { ColorLab } from "./ColorLab.jsx";
import {
  createJourneyPlan,
  diversifyJourneyPlan,
  todayJourneyPlan,
  journeyThemePlan,
} from "./foundations.js";
const ISLAND_HINTS = {
  compter: "Problèmes, suites, monnaie, heure et calcul",
  lettres: "Syllabes en briques, sons, mots et phrases",
  observer: "Temps, corps, animaux, matière et objets",
  couleurs: "Mélange les couleurs avec le disque magique",
};
export function GentleHome({
  progress,
  onOpen,
  onBuild,
  onParent,
  onTele,
  busy,
  status,
  pendingCount,
  warning,
  notice,
  children,
}) {
  const completed = completedToday(progress.attempts, dayKey());
  const level = progress.foundationLevel || 1;
  const generated = createJourneyPlan(dayKey(), level, progress.attempts);
  const today = diversifyJourneyPlan(todayJourneyPlan(progress.dailyPlans?.find(p => p.day === generated.day && p.round === generated.round), generated), progress.attempts);
  const [muted, setMute] = useState(isMuted);
  const counts = Object.fromEntries(
    Object.keys(ISLANDS).map((theme) => [
      theme,
      journeyThemePlan(today, theme).questionIds.filter((id) => completed.has(id)).length,
    ]),
  );
  const gems = Object.values(counts).reduce((a, b) => a + b, 0);
  const chestOpen = gems >= today.questionIds.length;
  const [lab, setLab] = useState(false);
  const stickers = earnedStickers(progress);
  const boxes = dayBoxes(dayKey(), completed.size, progress.constructions);
  const yesterday = dayBefore(dayKey());
  const late = dayBoxes(yesterday, completedToday(progress.attempts, yesterday).size, progress.constructions)
    .find((b) => b.ready && !b.built);
  const box = boxes.find((b) => !b.built);
  const hello = !box
    ? "Tout est construit ! Quel bel atelier !"
    : box.ready
      ? "Ta boîte de briques est pleine ! Tu peux construire !"
      : box.bricks.length
        ? `Déjà ${box.bricks.length} briques ! Encore ${box.missing} défi${box.missing > 1 ? "s" : ""} pour remplir la boîte.`
        : "Choisis une île ! Chaque défi te donne des briques à assembler.";
  const open = (theme) => {
    unlockVoice();
    playSound("tap");
    onOpen(theme);
  };
  const nextIsland = Object.keys(ISLANDS).find((theme) => counts[theme] < 6);
  const build = (b) => {
    unlockVoice();
    playSound("tap");
    onBuild(b);
  };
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
              hush();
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
        <div className="buddies">
          {FRIENDS.map((name) => (
            <Buddy key={name} name={name} mood={chestOpen ? "happy" : "calm"} caption />
          ))}
        </div>
        <p className="buddies-bubble">{hello}</p>
        <h1>Où partons-nous aujourd’hui ?</h1>
      </section>
      <DayObject boxes={boxes} late={late} onBuild={build} busy={busy}
        onPlay={nextIsland && (() => open(nextIsland))} />
      <div className="gentle-choices">
        {Object.entries(ISLANDS).map(([theme, island], i) => (
          <button
            key={theme}
            disabled={busy}
            onClick={() => open(theme)}
            className={`gentle-choice island-card choice-${i} ${counts[theme] >= 6 ? "island-done" : ""}`}
            style={{ "--island": island.color }}
          >
            <span className="island-emoji" aria-hidden="true">
              {island.emoji}
            </span>
            <strong>{island.name}</strong>
            <small>{ISLAND_HINTS[theme]}</small>
            <Gems filled={counts[theme]} gem={island.gem} />
            <span className="journey-card-progress">
              {counts[theme]} / 6 étapes{counts[theme] >= 6 ? " · île explorée ! 🎉" : ""}
            </span>
          </button>
        ))}
      </div>
      <button className="tv-open" onClick={() => { playSound("tap"); onTele(); }}>
        📺 Jouer ensemble sur la télé
      </button>
      <section className="treasure" aria-label="Album et constructions">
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
        <Shelf constructions={progress.constructions} />
      </section>
      <button className="lab-open" onClick={() => { unlockVoice(); setLab(true); }}>
        🎨 Le labo des couleurs : fabrique toutes les couleurs
      </button>
      {lab && <ColorLab onClose={() => setLab(false)} />}
      {status === "offline" && (
        <p className="gentle-message" role="alert">
          Le carnet se reconnecte. Tu peux jouer ; un adulte peut vérifier que Tailscale est activé.{" "}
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
      {(busy || notice) && (
        <p className="gentle-message home-toast" role={busy ? "status" : "alert"}>
          {busy ? "Le bateau arrive sur l’île…" : notice}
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
