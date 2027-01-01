// Le jeu à plusieurs : une seule partie pour la famille, gardée en mémoire. Les écrans la suivent
// par un flux d'événements (SSE), qui traverse Caddy et Tailscale sans réglage.
import { GroupError, createGame, gameView, play } from "../src/groupe.js";

const MAX_SCREENS = 20;
const FORGET = 6 * 3600e3;
/** L'adresse de l'écran télé sur le réseau de la maison, à envoyer à un Chromecast ; vide si elle n'est pas réglée. */
export function tvAddress(value) {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) ? `${url.origin}/` : "";
  } catch {
    return "";
  }
}
export function createTele(address = process.env.TAHA_TV_ADRESSE) {
  const adresse = tvAddress(address);
  const screens = new Map(); // réponse HTTP -> est-ce une télé ?
  const used = new Set();
  let game = null;
  let touched = 0;
  const view = () => ({ tvs: [...screens.values()].filter(Boolean).length, adresse, game: game && gameView(game) });
  const write = (res) => res.write(`data: ${JSON.stringify(view())}\n\n`);
  const broadcast = () => {
    for (const res of screens.keys()) write(res);
  };
  const beat = setInterval(() => {
    if (game && Date.now() - touched > FORGET) {
      game = null;
      broadcast();
    }
    // Garde la connexion ouverte à travers les relais.
    for (const res of screens.keys()) res.write(": \n\n");
  }, 20000);
  beat.unref();
  return {
    follow(req, res, isTv) {
      if (screens.size >= MAX_SCREENS) {
        res.writeHead(503).end();
        return;
      }
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
        "X-Content-Type-Options": "nosniff",
      });
      res.write("retry: 2000\n\n");
      screens.set(res, isTv);
      res.on("error", () => {});
      res.on("close", () => {
        screens.delete(res);
        if (isTv) broadcast();
      });
      if (isTv) broadcast();
      else write(res);
    },
    /** Renvoie l'état après le geste ; lève GroupError si la partie demandée est invalide. */
    act(m) {
      let changed = true;
      if (m?.a === "commencer") game = createGame(m.partie, used);
      else if (m?.a === "terminer") game = null;
      else changed = Boolean(game && m && play(game, m, used));
      if (changed) {
        touched = Date.now();
        broadcast();
      }
      return view();
    },
    close() {
      clearInterval(beat);
      for (const res of screens.keys()) res.end();
    },
  };
}
export { GroupError };
