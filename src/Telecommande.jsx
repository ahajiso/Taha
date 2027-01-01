// La télécommande : l'adulte prépare la partie, saisit les réponses des enfants et fait avancer la télé.
import React, { useEffect, useState } from "react";
import { FRIENDS, THEMES } from "./aventures.js";
import { OBJECTS, misfit } from "./constructions.js";
import { Assembly, ObjectPicture } from "./construction.jsx";
import { ISLANDS, playSound } from "./fun.jsx";
import { LENGTHS, MAX_PLAYERS, answerText, countMax, isComplete } from "./groupe.js";
import { BeadTray, Brick, PaintShelf, TensBoard } from "./materiel.jsx";
import { canCast, castTo, openOnScreen } from "./cast.js";
import { useAwake, useTele } from "./useTele.js";
import "./telecommande.css";

const SAVED = "taha-jeu-groupe";
const LEVELS = { 1: "Facile", 2: "Moyen", 3: "Plus difficile" };
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVED)) || {};
  } catch {
    return {};
  }
};
const strings = (list) => Array.isArray(list) && list.every((x) => typeof x === "string");

/** Envoyer l'écran du jeu, sans rien taper sur la télé. Un écran déjà ouvert n'est pas forcément la télé : l'envoi reste possible. */
function SendToTv({ adresse, tvs }) {
  const [state, setState] = useState("");
  const cast = async () => {
    setState("wait");
    try {
      setState((await castTo(adresse)) ? "sent" : "");
    } catch (error) {
      console.warn("Chromecast", error);
      setState(error?.code === "receiver_unavailable" ? "none" : "fail");
    }
  };
  const open = async () => setState((await openOnScreen("/tele")) ? "opened" : "blocked");
  const computer = !/Android|iPhone|iPad|Mobile/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1);
  const note = {
    sent: "Envoyé. Le jeu s’ouvre sur la télé dans quelques secondes.",
    none: "Aucune télé Chromecast ou Google TV trouvée sur ce réseau.",
    fail: "La télé n’a pas répondu. Vérifiez que cet appareil et la télé sont sur le même Wi-Fi, puis réessayez.",
    opened: "L’écran du jeu est ouvert. S’il n’est pas sur la télé, glissez sa fenêtre dessus.",
    blocked: "Le navigateur a bloqué la fenêtre. Autorisez-la, puis réessayez.",
  }[state];
  return (
    <section className={`rc-tv ${tvs ? "rc-on" : ""}`} aria-label="Connecter la télé">
      {tvs > 0 && <p role="status">📺 {tvs > 1 ? `${tvs} écrans sont prêts.` : "Un écran est prêt."} Rien sur la télé ? Envoyez-lui le jeu :</p>}
      <div className="rc-chips">
        {canCast() && adresse && <button className="rc-chip" disabled={state === "wait"} onClick={cast}>{state === "wait" ? "Recherche de la télé…" : "📺 Envoyer à la télé"}</button>}
        {computer && <button className="rc-chip" onClick={open}>🖥️ Ouvrir sur l’écran branché</button>}
      </div>
      {note && <p role="status">{note}</p>}
      {["none", "fail"].includes(state) && computer && <p>Télé AirPlay (Apple TV, Samsung, LG…) : sur un Mac, ouvrez le Centre de contrôle, puis « Recopie de l’écran », et utilisez la télé comme écran séparé. Touchez ensuite « Ouvrir sur l’écran branché ».</p>}
      {!adresse ? <p>Pour envoyer le jeu à un Chromecast ou une Google TV, lancez une fois sur le Mac mini : <b>bash deploy/ouvrir-tele.sh</b></p>
        : (!canCast() || !adresse.includes("?")) && <p>{!canCast() && "Pour envoyer le jeu sans fil, ouvrez cette page dans Chrome, sur un ordinateur ou un téléphone Android. "}{!adresse.includes("?") && <>Ou, dans le navigateur de la télé, ouvrez <b>{adresse.replace(/^http:\/\/|\/$/g, "")}</b>.</>}</p>}
    </section>
  );
}

function Setup({ tvs, adresse, level, online, onStart }) {
  const [saved] = useState(load);
  const [names, setNames] = useState(() => (strings(saved.names) ? [...new Set([...FRIENDS, ...saved.names])] : FRIENDS));
  const [players, setPlayers] = useState(() => (strings(saved.players) && saved.players.length ? saved.players : FRIENDS));
  const [themes, setThemes] = useState(() => (strings(saved.themes) && saved.themes.some((t) => THEMES.includes(t)) ? saved.themes : THEMES));
  const [length, setLength] = useState(() => (LENGTHS.includes(saved.length) ? saved.length : 10));
  const [hard, setHard] = useState(level);
  const [object, setObject] = useState(null);
  const [name, setName] = useState("");
  const [failed, setFailed] = useState(false);
  const toggle = (set) => (value) => set((old) => (old.includes(value) ? old.filter((v) => v !== value) : [...old, value]));
  const add = (event) => {
    event.preventDefault();
    const clean = name.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);
    if (!clean) return;
    setNames((old) => [...new Set([...old, clean])]);
    setPlayers((old) => [...new Set([...old, clean])]);
    setName("");
  };
  const start = async () => {
    try {
      localStorage.setItem(SAVED, JSON.stringify({ names, players, themes, length }));
    } catch {}
    setFailed(!(await onStart({ players, themes, length, level: hard, object })));
  };
  const Choice = ({ on, onPick, children, ...props }) => <button className="rc-chip" aria-pressed={on} onClick={onPick} {...props}>{children}</button>;
  return (
    <>
      <h1>Jouer ensemble sur la télé</h1>
      <SendToTv adresse={adresse} tvs={tvs} />
      <section>
        <h2>Qui joue ?</h2>
        <div className="rc-chips">
          {names.map((n) => <Choice key={n} on={players.includes(n)} disabled={!players.includes(n) && players.length >= MAX_PLAYERS} onPick={() => toggle(setPlayers)(n)}>{n}</Choice>)}
        </div>
        <form className="rc-add" onSubmit={add}>
          <input aria-label="Ajouter un prénom" placeholder="Ajouter un prénom" maxLength={14} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
          <button disabled={!name.trim() || players.length >= MAX_PLAYERS}>Ajouter</button>
        </form>
      </section>
      <section>
        <h2>À quoi ?</h2>
        <div className="rc-chips">{THEMES.map((t) => <Choice key={t} on={themes.includes(t)} onPick={() => toggle(setThemes)(t)}>{ISLANDS[t].emoji} {ISLANDS[t].name}</Choice>)}</div>
      </section>
      <section>
        <h2>Combien de défis ?</h2>
        <div className="rc-chips">{LENGTHS.map((n) => <Choice key={n} on={length === n} onPick={() => setLength(n)}>{n} défis</Choice>)}</div>
      </section>
      <section>
        <h2>Quel niveau ?</h2>
        <div className="rc-chips">{Object.entries(LEVELS).map(([n, label]) => <Choice key={n} on={hard === Number(n)} onPick={() => setHard(Number(n))}>{label}</Choice>)}</div>
      </section>
      <section>
        <h2>Que construit l’équipe ?</h2>
        <div className="rc-objects">
          <button aria-pressed={object === null} onClick={() => setObject(null)}><span className="rc-surprise">🎁</span><small>Surprise</small></button>
          {Object.values(OBJECTS).map((o) => (
            <button key={o.id} aria-pressed={object === o.id} onClick={() => setObject(o.id)}><ObjectPicture object={o} /><small>{o.name}</small></button>
          ))}
        </div>
      </section>
      {failed && <p className="rc-alert" role="alert">La partie n’a pas pu commencer. Vérifiez la connexion, puis réessayez.</p>}
      <div className="rc-bar"><button className="rc-main" disabled={!players.length || !themes.some((t) => THEMES.includes(t)) || online === false} onClick={start}>Commencer la partie</button></div>
    </>
  );
}

/** La saisie de la réponse donnée par les enfants. */
function Entry({ h, answer, onChange }) {
  const pick = (value) => {
    playSound("tap");
    onChange(value);
  };
  if (h.kind === "match")
    return (
      <div className="rc-choices">
        {h.choices.map((c) => (
          <button key={c.value} aria-pressed={answer === c.value} onClick={() => pick(c.value)}>
            {c.color && <i className="paint-pot" style={{ background: c.color }} />}
            {c.symbol && <span aria-hidden="true">{c.symbol}</span>}
            <strong>{c.label}</strong>
          </button>
        ))}
      </div>
    );
  if (h.kind === "bricks")
    return (
      <>
        <div className="brick-wall" aria-label="Le mur">
          {Array.from({ length: h.count }, (_, slot) => answer[slot] === undefined ? <span className="brick brick-empty" key={slot} /> : (
            <Brick key={slot} text={h.bricks[answer[slot]]} index={answer[slot]} label={`Retirer ${h.bricks[answer[slot]]}`} onClick={() => pick(answer.filter((_, i) => i !== slot))} />
          ))}
        </div>
        <div className="brick-box">
          {h.bricks.map((text, i) => <Brick key={i} text={text} index={i} disabled={answer.includes(i) || answer.length >= h.count} onClick={() => pick([...answer, i])} />)}
        </div>
      </>
    );
  if (h.kind === "paint")
    return <PaintShelf paints={h.paints} chosen={answer} onPick={(name) => pick(answer.includes(name) ? answer.filter((p) => p !== name) : [...answer, name].slice(-2))} />;
  const count = Number(answer);
  if (h.kind === "beads") return <BeadTray count={count} onChange={(n) => pick(n ? String(n) : "")} />;
  if (h.kind === "tens") return <TensBoard tens={Math.floor(count / 10)} units={count % 10} onChange={(tens, units) => pick(tens + units ? String(tens * 10 + units) : "")} />;
  if (h.kind === "clap")
    return (
      <div className="rc-chips rc-counts">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} className="rc-chip" aria-label={`${n} ${n > 1 ? "syllabes" : "syllabe"}`} aria-pressed={count === n} onClick={() => pick(String(n))}>{n}</button>)}
      </div>
    );
  return (
    <>
      <output className="number-answer" aria-label="La réponse">{answer || "?"}</output>
      <div className="number-pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button key={d} aria-label={`Chiffre ${d}`} disabled={answer.length >= 2} onClick={() => pick((answer + d).replace(/^0+(?=\d)/, ""))}>{d}</button>
        ))}
        <button aria-label="Effacer" onClick={() => pick("")}>⌫</button>
      </div>
    </>
  );
}
function Driving({ game, send }) {
  const { question, phase, step, tries, wrong } = game;
  const h = question.hands;
  // La saisie s'affiche ici tout de suite, et part vers la télé.
  const [answer, setAnswer] = useState(game.answer);
  const [fresh, setFresh] = useState(!wrong);
  useEffect(() => setAnswer(game.answer), [step]);
  useEffect(() => setFresh(!wrong), [tries, wrong]);
  const act = (a, more) => send({ a, step, ...more });
  const change = (value) => {
    setAnswer(value);
    setFresh(true);
    act("reponse", { value });
  };
  const aloud = [h.say?.replace(/^syl:/, ""), h.sayMore].filter(Boolean).join(". ");
  const max = countMax(h);
  const done = phase === "bravo";
  return (
    <>
      <div className="rc-turn">
        <strong>{game.player ? `C’est à ${game.player}` : "Toute l’équipe répond"}</strong>
        {!done && game.players.length > 1 && <button className="rc-link" onClick={() => act("joueur")}>Passer au suivant</button>}
      </div>
      <h1>{question.prompt.replace(/ ([?!:»])/g, "\u00a0$1")}</h1>
      {aloud && <p className="rc-aloud">🔊 À lire si la télé est muette : <b>{aloud}</b></p>}
      {done ? (
        <div className="rc-done">
          <p>{game.shown ? "La réponse est à l’écran." : "Bonne réponse !"}</p>
          <b>{h.feedback || answerText(h)}</b>
          {h.offline && <small>Après la partie : {h.offline}</small>}
        </div>
      ) : (
        <>
          <p className="rc-expected">Réponse attendue : <b>{answerText(h)}</b></p>
          <Entry h={h} answer={answer} onChange={change} />
          {wrong && !fresh && <p className="rc-alert" role="alert">Ce n’est pas ça. Les enfants peuvent changer leur réponse.</p>}
        </>
      )}
      {!done && (
        <div className="rc-tools">
          {max > 0 && <button onClick={() => act("compter")}>👆 Compter{game.count ? ` (${game.count})` : ""}</button>}
          <button onClick={() => act("ecouter")}>🔊 Répéter</button>
          <button onClick={() => act("indice")} disabled={game.hint}>💡 Indice</button>
          <button onClick={() => act("autre")}>🔀 Autre question</button>
          <button onClick={() => act("montrer")}>👀 Montrer la réponse</button>
        </div>
      )}
      <div className="rc-bar">
        {done ? <button className="rc-main" onClick={() => act("suivant")}>{game.index + 1 === game.length ? "Construire ensemble" : "Défi suivant"}</button>
          : <button className="rc-main" disabled={!isComplete(h, answer) || !fresh} onClick={() => act("valider")}>Valider la réponse</button>}
      </div>
    </>
  );
}

/** La construction finale : les enfants se passent cet appareil et posent une brique chacun. */
function Building({ game, send }) {
  const { step, placed, chosen, why, tries, player, players } = game;
  const object = OBJECTS[game.object];
  const [mine, setMine] = useState(chosen);
  const [ending, setEnding] = useState(false);
  // Ne suit que les briques posées : deux appuis rapides ne doivent pas ramener la brique d’avant.
  useEffect(() => setMine(chosen), [step, tries]);
  const act = (a, more) => send({ a, step, ...more });
  const choose = (i) => {
    const brick = mine === i ? null : i;
    playSound("tap");
    setMine(brick);
    act("prendre", { brick });
  };
  const put = (brick, slot) => {
    playSound(misfit(object, brick, slot) ? "oops" : "click");
    setMine(null);
    act("poser", { brick, slot });
  };
  return (
    <div className="rc-build" style={{ "--cols": object.cols, "--rows": object.rows.length }}>
      <div className="rc-turn">
        <strong>{players.length > 1 ? `C’est à ${player}` : player}</strong>
        {players.length > 1 && <button className="rc-link" onClick={() => act("joueur")}>Passer au suivant</button>}
      </div>
      {players.length > 1 && <p>Donnez l’appareil à {player} : une brique chacun.</p>}
      <Assembly object={object} placed={new Set(placed)} chosen={mine} help={tries >= 2} message={why} onChoose={choose} onPut={put} />
      <p className="rc-count">{placed.length} / {object.pieces.length} briques posées</p>
      <div className="rc-tools">
        <button onClick={() => act("ecouter")}>🔊 Répéter</button>
        {ending ? <button onClick={() => act("finir")}>Oui, poser toutes les briques</button> : <button onClick={() => setEnding(true)}>⏩ Finir la construction</button>}
      </div>
    </div>
  );
}

export function Telecommande({ level, onClose }) {
  const { online, tvs, adresse, game, send } = useTele();
  const [ending, setEnding] = useState(false);
  const [linking, setLinking] = useState(false);
  useAwake();
  const key = game ? game.phase === "fin" ? "fin" : game.phase === "construire" ? "chantier" : "jeu" : "reglages";
  useEffect(() => {
    window.scrollTo(0, 0);
    setEnding(false);
  }, [key, key === "jeu" && game.step]);
  const start = (partie) => send({ a: "commencer", partie });
  return (
    <main className="remote">
      <header>
        <button className="rc-link" onClick={onClose}>← Accueil</button>
        {game && key === "jeu" && <span>Défi {game.index + 1} / {game.length}</span>}
        {game && <span role="status" className={tvs ? "rc-ok" : "rc-off"}>{tvs ? "📺 Écran connecté" : "📺 Télé absente"}</span>}
        {["jeu", "chantier"].includes(key) && tvs > 0 && <button className="rc-link" aria-expanded={linking} onClick={() => setLinking(!linking)}>Envoyer à la télé</button>}
      </header>
      {online === false && <p className="rc-alert" role="alert">La connexion avec le jeu est coupée. Elle revient toute seule.</p>}
      {["jeu", "chantier"].includes(key) && (!tvs || linking) && <SendToTv adresse={adresse} tvs={tvs} />}
      {online === null ? <p>La partie arrive…</p> : key === "reglages" ? <Setup tvs={tvs} adresse={adresse} level={level} online={online} onStart={start} />
        : key === "jeu" ? <Driving key={game.step} game={game} send={send} /> : key === "chantier" ? <Building game={game} send={send} /> : (
          <div className="rc-done">
            <h1>Bravo à toute l’équipe{"\u00a0"}!</h1>
            <p>Vous avez construit {OBJECTS[game.object].name}.</p>
            <div className="rc-bar"><button className="rc-main" onClick={() => send({ a: "terminer" })}>Faire une autre partie</button></div>
          </div>
        )}
      {["jeu", "chantier"].includes(key) && (ending ? (
        <div className="rc-end"><p>Arrêter la partie pour tout le monde ?</p><button onClick={() => send({ a: "terminer" })}>Arrêter</button><button onClick={() => setEnding(false)}>Continuer à jouer</button></div>
      ) : <button className="rc-link rc-stop" onClick={() => setEnding(true)}>Arrêter la partie</button>)}
    </main>
  );
}
