// Installation sur téléphone ou tablette, copie hors ligne et mises à jour de l'appli.
import React, { useEffect, useState } from "react";
import { LOGIN_KEY } from "./useProgress.js";

// Android propose l'installation très tôt : on garde la proposition pour l'espace parent.
let proposal = null;
const listeners = new Set();
const changed = () => listeners.forEach((f) => f());
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  proposal = event;
  changed();
});
window.addEventListener("appinstalled", () => {
  proposal = null;
  changed();
});
const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// Un iPad se présente comme un Mac, avec un écran tactile.
const isApple = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

if (new URLSearchParams(location.search).has("connexion")) history.replaceState(null, "", "/");

/** Après une coupure, Safari ne redemande pas le mot de passe de lui-même : on passe par une vraie page. */
export function askLogin() {
  if (!navigator.serviceWorker?.controller) return;
  try {
    // Une seule fois, pour ne jamais tourner en rond.
    if (sessionStorage.getItem(LOGIN_KEY)) return;
    sessionStorage.setItem(LOGIN_KEY, "1");
  } catch {
    return;
  }
  location.replace("/?connexion");
}

/** Recharge l'appli quand une nouvelle version est prête, seulement écran éteint ou appli quittée. */
export function useAppUpdates(idle) {
  const [updated, setUpdated] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || !navigator.serviceWorker) return;
    const sw = navigator.serviceWorker;
    let known = Boolean(sw.controller);
    const replaced = () => {
      if (known) setUpdated(true);
      known = true;
    };
    const check = () => {
      if (document.visibilityState === "visible")
        sw.getRegistration().then((r) => r?.update()).catch(() => {});
    };
    sw.addEventListener("controllerchange", replaced);
    document.addEventListener("visibilitychange", check);
    let timer;
    sw.register("/sw.js")
      .then(() => sw.ready)
      .then((registration) => {
        if (!isInstalled()) return;
        navigator.storage?.persist?.().catch(() => {});
        timer = setTimeout(() => registration.active?.postMessage("garder-les-voix"), 5000);
      })
      .catch(() => {});
    return () => {
      clearTimeout(timer);
      sw.removeEventListener("controllerchange", replaced);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  useEffect(() => {
    if (!updated || !idle) return;
    const reload = () => {
      if (document.visibilityState === "hidden") location.reload();
    };
    reload();
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [updated, idle]);
}

export function InstallPanel() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((n) => n + 1);
    listeners.add(update);
    return () => listeners.delete(update);
  }, []);
  return (
    <section className="panel install-panel">
      <img src="/icons/icone-192.png" alt="" width="64" height="64" />
      <div>
        <h2>L’appli sur le téléphone</h2>
        {isInstalled() ? (
          <p>L’appli est installée sur cet appareil. Elle se met à jour toute seule.</p>
        ) : proposal ? (
          <>
            <p>Elle aura son icône et s’ouvrira en plein écran, comme les autres applis.</p>
            <button
              className="button primary"
              onClick={async () => {
                const event = proposal;
                proposal = null;
                await event.prompt();
                changed();
              }}
            >
              Installer l’appli
            </button>
          </>
        ) : isApple() ? (
          <ol>
            <li>Ouvrez cette page dans Safari.</li>
            <li>Touchez le bouton Partager. S’il n’est pas visible, touchez d’abord « ••• ».</li>
            <li>Choisissez « Sur l’écran d’accueil », puis « Ajouter ».</li>
          </ol>
        ) : (
          <ol>
            <li>Ouvrez cette page dans Chrome sur le téléphone ou la tablette.</li>
            <li>Touchez le menu « ⋮ » en haut à droite.</li>
            <li>Choisissez « Ajouter à l’écran d’accueil » ou « Installer l’application ».</li>
          </ol>
        )}
        <p className="small-note">
          Tailscale doit être actif sur l’appareil, comme pour le site.
        </p>
      </div>
    </section>
  );
}
