// L'écran de la télé : tout se regarde, rien ne se touche. L'adulte pilote depuis son appareil (Telecommande.jsx).
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/nunito";
import "./gentle.css";
import "./fun.css";
import "./tele.css";
import { FRIENDS, PAINTS } from "./aventures.js";
import { BUILD_HELP, OBJECTS, builtText, goalText } from "./constructions.js";
import { AssemblyPicture, LooseBricks, ObjectPicture } from "./construction.jsx";
import { Buddy, Confetti, playSound, retry } from "./fun.jsx";
import { GROUP_CHEERS, SHOWN, TEAM_CHEER, turnText, turnVoice } from "./groupe.js";
import { Bricks, Clock, Coins, Disc, TenBars, Train } from "./materiel.jsx";
import { keepReceiver } from "./cast.js";
import { useAwake, useTele } from "./useTele.js";
import { readQuestion, say, syllable } from "./voix.js";

const WIDTH = 1280, HEIGHT = 720;
const spaced = (text) => text.replace(/ ([?!:»])/g, "\u00a0$1");
const cheerOf = (g) => (g.shown ? SHOWN : g.player ? GROUP_CHEERS[g.index % GROUP_CHEERS.length] : TEAM_CHEER);

/* ---------- Ce que la télé dit et joue ---------- */
function useVoice(game) {
  const before = useRef(null);
  useEffect(() => {
    const old = before.current, g = game;
    before.current = g;
    if (!g) return;
    const h = g.question.hands;
    if (g.phase === "construire") {
      const team = g.players.length > 1;
      if (old?.phase !== "construire" || g.replay !== old.replay) return void say([goalText(OBJECTS[g.object]), BUILD_HELP, team && turnVoice(g.player)]);
      if (g.tries > old.tries) {
        playSound("oops");
        return void say(g.why);
      }
      if (g.step !== old.step) {
        playSound(g.placed.length > old.placed.length ? "click" : "tap");
        return void (team && say(turnVoice(g.player)));
      }
      if (g.chosen !== null && g.chosen !== old.chosen) playSound("tap");
      return;
    }
    if (!old || old.step !== g.step || old.object !== g.object) {
      if (g.phase === "fin") {
        playSound("fanfare");
        return void say([builtText(OBJECTS[g.object]), TEAM_CHEER]);
      }
      if (g.phase === "question") {
        playSound("tap");
        return void say([g.step === 1 && goalText(OBJECTS[g.object]), turnVoice(g.player), ...readQuestion(g.question)]);
      }
    }
    if (g.phase === "bravo" && old?.phase !== "bravo") {
      playSound(g.shown ? "tap" : "success");
      return void say([cheerOf(g), ...[h.sayFeedback].flat()]);
    }
    if (!old) return;
    if (g.wrong && !old.wrong) {
      playSound("oops");
      return void say(retry(g.tries - 1));
    }
    if (g.hint && !old.hint) return void say(h.demo);
    if (g.replay !== old.replay) return void say(g.phase === "question" ? readQuestion(g.question) : [h.sayFeedback].flat());
    if (g.turn !== old.turn) return void say(turnVoice(g.player));
    if (g.count !== old.count) return playSound("tap");
    if (JSON.stringify(g.answer) === JSON.stringify(old.answer)) return;
    playSound(h.kind === "clap" ? "drum" : "tap");
    if (h.kind === "match") {
      const c = h.choices.find((x) => x.value === g.answer);
      if (c && (c.say || h.category)) say(c.say || c.label);
    } else if (h.format === "briques" && g.answer.length > old.answer.length) say(syllable(h.bricks[g.answer.at(-1)]));
    else if (h.kind === "paint" && g.answer.length > old.answer.length) say(g.answer.at(-1));
  }, [game]);
}
/** Beaucoup de navigateurs n'autorisent le son qu'après un geste : le bouton reste tant qu'il le faut. */
function SoundButton() {
  const [silent, setSilent] = useState(false);
  const button = useRef(null);
  const tryOut = () => new Audio("/voix/silence.mp3").play().then(() => setSilent(false), () => setSilent(true));
  useEffect(() => void tryOut(), []);
  useEffect(() => button.current?.focus(), [silent]);
  return silent && (
    <button ref={button} className="tv-sound" onClick={() => { playSound("tap"); tryOut(); }}>
      🔇 Appuie sur OK pour mettre le son
    </button>
  );
}

/* ---------- Le matériel, à regarder ---------- */
function Counting({ counters, symbol, count }) {
  const { a, b, operation, scene } = counters;
  const picture = ["autobus", "cachette"].includes(scene) ? "🧒" : scene === "calcul" ? "🧱" : symbol;
  const item = (key, { number, away, slot } = {}) => (
    <span key={key} className={`counter ${number ? "counter-on" : ""} ${away ? "counter-away" : ""} ${slot ? "counter-slot" : ""}`}>
      {!slot && <span>{picture}</span>}
      {number > 0 && <b>{number}</b>}
    </span>
  );
  const row = (n, of, name) => <span className="counter-group" key={name}>{Array.from({ length: n }, (_, i) => item(`${name}${i}`, of(i)))}</span>;
  const upTo = (n) => (n <= count ? n : 0);
  let content;
  if (operation === "partage") {
    const names = b === 3 ? FRIENDS : FRIENDS.slice(1);
    content = (
      <>
        {row(a - count, () => ({}), "reste")}
        <div className="tv-share">
          {names.map((name, i) => <div key={name}><strong>{name}</strong><span>{symbol.repeat(Math.floor((count + b - 1 - i) / b))}</span></div>)}
        </div>
      </>
    );
  } else if (scene === "ecart")
    content = [["Taha", a], ["Enzo", b]].map(([name, n]) => (
      <div className="counter-row" key={name}><strong>{name}</strong>{row(n, (i) => ({ number: name === "Taha" && i >= b ? upTo(i - b + 1) : 0 }), name)}</div>
    ));
  else if (scene === "manque") content = row(a, (i) => (i < b ? {} : { slot: true, number: upTo(i - b + 1) }), "m");
  else if (operation === "plus")
    content = (
      <div className="tv-plus">
        {row(a, (i) => ({ number: upTo(i + 1) }), "a")}
        {b > 0 && <><b className="counter-plus">+</b>{row(b, (i) => ({ number: upTo(a + i + 1) }), "b")}</>}
      </div>
    );
  // On enlève d'abord, en partant de la fin, puis on compte ce qui reste.
  else content = row(a, (i) => ({ away: a - i <= Math.min(count, b), number: count > b + i && i < a - b ? i + 1 : 0 }), "a");
  return <div className={`counters tv-counters ${a + (operation === "plus" ? b : 0) > 18 ? "tv-many" : ""}`}>{content}</div>;
}
function Support({ h, answer, turning }) {
  const colors = h.kind === "paint" ? answer : h.format === "pot" ? [h.mix[0], answer || null] : h.mix;
  return (
    <>
      {h.symbol && !h.counters && <span className="tv-picture">{h.symbol}</span>}
      {h.speaker && <span className="tv-picture">👂</span>}
      {h.display && <b className="tv-display">{h.display}</b>}
      {h.written && <div className="tv-word">{h.written.map((p, i) => <b key={i} className={`tone-${i % 2}`}>{p}</b>)}</div>}
      {h.sentence && (
        <div className="tv-sentence">
          {h.sentence.split(" ").map((word, w) => <span key={w}>{word.split("·").map((p, i) => <b key={i} className={`tone-${i % 2}`}>{p}</b>)}</span>)}
        </div>
      )}
      {h.pieces && <Bricks parts={h.pieces.map((p) => (p === "?" && answer ? answer : p))} hole={h.pieces.indexOf("?")} />}
      {h.train && <Train values={h.train.map((v) => (v === "?" && answer ? answer : v))} />}
      {h.clock && <Clock hour={h.clock[0]} minutes={h.clock[1]} />}
      {h.coins && <Coins values={h.coins} />}
      {h.bars !== undefined && <TenBars count={h.bars} />}
      {(h.mix || h.kind === "paint") && (
        <div className="disc-area">
          <Disc key={`${turning}${colors}`} colors={[colors[0], colors[1]]} spin={turning || Boolean(h.mixReveal)} />
          {["pot", "recette"].includes(h.format) && <span className="paint-goal">à obtenir<i style={{ background: PAINTS[h.result] }} /></span>}
        </div>
      )}
    </>
  );
}
function Answer({ h, answer, glow }) {
  if (h.kind === "match")
    return (
      <div className="tv-choices">
        {h.choices.map((c) => (
          <div key={c.value} role="img" aria-label={c.label} className={`tv-choice ${answer === c.value ? "tv-chosen" : ""} ${glow && c.value === h.target ? "tv-right" : ""}`}>
            {c.color && <i className="paint-pot" style={{ background: c.color }} />}
            {c.symbol && <span>{c.symbol}</span>}
            {!c.hideLabel && <strong className={c.symbol || c.color ? "" : "tv-alone"}>{c.label}</strong>}
          </div>
        ))}
      </div>
    );
  if (h.kind === "bricks")
    return (
      <>
        <Bricks parts={Array.from({ length: h.count }, (_, i) => (answer[i] === undefined ? "" : h.bricks[answer[i]]))} hole={answer.length < h.count ? answer.length : -1} />
        <div className="tv-choices">{h.bricks.map((text, i) => <div key={i} className={`tv-choice tv-brick ${answer.includes(i) ? "tv-used" : ""}`}><strong>{text}</strong></div>)}</div>
      </>
    );
  if (h.kind === "paint")
    return (
      <div className="tv-choices">
        {h.paints.map((name) => (
          <div key={name} className={`tv-choice tv-paint ${answer.includes(name) ? "tv-chosen" : ""}`}><i className="paint-pot" style={{ background: PAINTS[name] }} /><strong>{name}</strong></div>
        ))}
      </div>
    );
  if (h.kind === "clap") return <div className="tv-claps">{Array.from({ length: Number(answer) }, (_, i) => <span key={i}>🥁</span>)}{!answer && <em>Tapez dans vos mains !</em>}</div>;
  if (h.kind === "beads")
    return <div className="tv-tray">{Array.from({ length: 12 }, (_, i) => <span key={i}>{i < Number(answer) && <i className="simple-bead" />}</span>)}</div>;
  if (h.kind === "tens") return <div className="tv-tens"><TenBars count={Number(answer)} /></div>;
  return <output className={`tv-number ${answer ? "tv-filled" : ""}`}>{answer || "?"}</output>;
}

/* ---------- Les écrans ---------- */
function Team({ game }) {
  return (
    <div className={`tv-team ${game.players.length > 5 ? "tv-crowd" : ""}`}>
      {game.players.map((name, i) => (
        <span key={name} className={game.phase !== "fin" && (game.player === null || game.turn === i) ? "tv-active" : ""}>
          <Buddy name={name} small mood={game.phase === "bravo" && (game.player === null || game.turn === i) ? "happy" : "calm"} />
          <strong>{name}</strong>
        </span>
      ))}
    </div>
  );
}
/** L'objet à construire et la boîte de briques gagnées : elles sont posées à la fin, chacun son tour. */
function Site({ game }) {
  const object = OBJECTS[game.object];
  const building = game.phase === "construire";
  const count = building ? game.placed.length : game.bricks;
  const cell = Math.min(23, Math.floor(236 / object.cols), Math.floor((building ? 340 : 240) / object.rows.length));
  return (
    <aside className="tv-site">
      <strong>{building ? "Le modèle" : object.name[0].toUpperCase() + object.name.slice(1)}</strong>
      <div className="tv-plot" style={{ "--cell": `${cell}px` }}><ObjectPicture object={object} /></div>
      {!building && <div className="tv-box"><LooseBricks pieces={object.pieces.slice(0, game.bricks)} /></div>}
      <span className="tv-bar"><i style={{ width: `${(100 * count) / object.pieces.length}%` }} /></span>
      <span>{count} / {object.pieces.length} briques</span>
    </aside>
  );
}
function Building({ game }) {
  const object = OBJECTS[game.object];
  const cell = Math.min(38, Math.floor(372 / object.rows.length));
  return (
    <div className="tv-game">
      <header className="tv-top">
        <Team game={game} />
        <span className="tv-step">La construction</span>
      </header>
      <main className="tv-main tv-building" style={{ "--cell": `${cell}px`, "--cols": object.cols, "--rows": object.rows.length }}>
        <p className="tv-turn">{spaced(turnText(game.player))}</p>
        <div className="tv-body"><AssemblyPicture object={object} placed={new Set(game.placed)} chosen={game.chosen} help={game.tries >= 2} /></div>
        <div className="tv-foot" role="status"><b>{game.why || (game.chosen === null ? "Choisis une brique sur le téléphone." : "Maintenant, trouve sa place.")}</b></div>
      </main>
      <Site game={game} />
    </div>
  );
}
function Playing({ game }) {
  const { question, answer, phase, wrong } = game;
  const h = question.hands;
  const done = phase === "bravo";
  const won = OBJECTS[game.object].pieces.slice(game.before, game.bricks);
  // Après trois essais, la bonne réponse brille, comme dans le jeu en solo.
  const glow = done || game.tries >= 3;
  return (
    <div className="tv-game">
      <header className="tv-top">
        <Team game={game} />
        <span className="tv-step">Défi {game.index + 1} / {game.length}</span>
      </header>
      <main className="tv-main">
        <p className={`tv-turn ${done ? "tv-cheer" : ""}`}>{spaced(done ? cheerOf(game) : turnText(game.player))}</p>
        <h1 className={question.prompt.length > 75 ? "tv-long" : ""}>{spaced(question.prompt)}</h1>
        <div className="tv-body">
          <div className={`tv-support ${h.counters && h.display ? "tv-stacked" : ""}`}>
            {h.counters ? <Counting counters={h.counters} symbol={h.symbol} count={game.count} /> : null}
            <Support h={h} answer={answer} turning={wrong || done} />
          </div>
          <div className={`tv-answer ${wrong ? "tv-wrong" : ""} ${done ? "tv-good" : ""}`} key={wrong ? game.tries : "reponse"}>
            <Answer h={h} answer={answer} glow={glow} />
          </div>
        </div>
        <div className="tv-foot" role="status">
          {done ? <><b>{spaced(h.feedback || "")}</b>{won.length > 0 && <LooseBricks pieces={won} />}</>
            : wrong ? <b>{spaced(retry(game.tries - 1))}</b>
              : game.hint ? <span>💡 {spaced(h.demo)}</span> : null}
        </div>
      </main>
      <Site game={game} />
      {done && !game.shown && <Confetti seed={game.index + 1} count={50} />}
    </div>
  );
}
function Over({ game }) {
  const object = OBJECTS[game.object];
  return (
    <main className="tv-over">
      <Confetti seed={7} count={90} />
      <h1>{spaced(TEAM_CHEER)}</h1>
      <div className="tv-built" style={{ "--cell": `${Math.min(36, Math.floor(330 / object.rows.length))}px` }}><ObjectPicture object={object} /></div>
      <h2>Vous avez construit {object.name}{"\u00a0"}!</h2>
      <Team game={game} />
    </main>
  );
}
function Waiting({ online }) {
  return (
    <main className="tv-wait">
      <h1>Les petits explorateurs</h1>
      {/* Sans la clé du lien, un passant ne voit aucun prénom. */}
      <div className="buddies">{online && FRIENDS.map((name) => <Buddy key={name} name={name} caption />)}</div>
      <h2>La partie va bientôt commencer{"\u00a0"}!</h2>
      <p>{online === false ? "La télé cherche le jeu…" : <>Un adulte ouvre l’appli sur son téléphone ou sa tablette, puis touche <b>«{"\u00a0"}Jouer ensemble sur la télé{"\u00a0"}»</b>.</>}</p>
    </main>
  );
}
/** Après une coupure, la télé prend la nouvelle version de l'appli s'il y en a une. */
async function refresh() {
  try {
    const page = await (await fetch("/tele", { cache: "no-store" })).text();
    const mine = document.querySelector('script[type="module"]').getAttribute("src");
    if (/<div id="tele">/.test(page) && !page.includes(mine)) location.reload();
  } catch {}
}
function Tele() {
  const { online, game } = useTele(true, refresh);
  const [box, setBox] = useState({ x: 0, y: 0, scale: 0 });
  useAwake();
  useVoice(game);
  useEffect(() => {
    // Un seul dessin de 1280 × 720, agrandi à la taille de l'écran : toutes les télés montrent la même chose.
    const fit = () => {
      // La taille de la page, et non innerWidth, qui change quand le navigateur dézoome.
      const { clientWidth: w, clientHeight: h } = document.documentElement;
      const scale = Math.min(w / WIDTH, h / HEIGHT);
      setBox({ x: (w - WIDTH * scale) / 2, y: (h - HEIGHT * scale) / 2, scale });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div className="tv-stage" style={{ transform: `translate(${box.x}px, ${box.y}px) scale(${box.scale})` }}>
      {!game ? <Waiting online={online} /> : game.phase === "fin" ? <Over game={game} /> : game.phase === "construire" ? <Building game={game} /> : <Playing game={game} />}
      {online === false && game && <p className="tv-lost">La connexion revient…</p>}
      <SoundButton />
    </div>
  );
}
createRoot(document.getElementById("tele")).render(<Tele />);
keepReceiver().catch((error) => console.warn("Chromecast", error));
