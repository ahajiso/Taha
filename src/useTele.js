// Le lien avec la partie en cours : reçoit l'état en direct, envoie les gestes de l'adulte.
import { useCallback, useEffect, useRef, useState } from "react";

/** { online, tvs, adresse, game } ; « online » vaut null avant le premier état reçu. */
export function useTele(isTv = false, onReturn) {
  const [state, setState] = useState({ online: null, tvs: 0, adresse: "", game: null });
  const back = useRef(onReturn);
  back.current = onReturn;
  useEffect(() => {
    const key = new URLSearchParams(location.search).get("cle");
    let source, timer, lost = false, over = false;
    const open = () => {
      clearTimeout(timer);
      source?.close();
      source = new EventSource(isTv ? `/api/tele?ecran${key ? `&cle=${encodeURIComponent(key)}` : ""}` : "/api/tele");
      source.onmessage = (event) => {
        if (lost) back.current?.();
        lost = false;
        setState({ online: true, ...JSON.parse(event.data) });
      };
      source.onerror = () => {
        lost = true;
        setState((old) => ({ ...old, online: false }));
        // Le navigateur réessaie seul, sauf si le serveur a refusé la connexion.
        if (source.readyState === 2 && !over) timer = setTimeout(open, 3000);
      };
    };
    const wake = () => {
      if (document.visibilityState === "visible" && source.readyState !== 1) open();
    };
    open();
    document.addEventListener("visibilitychange", wake);
    return () => {
      over = true;
      clearTimeout(timer);
      source.close();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [isTv]);

  // Un geste à la fois, dans l'ordre où ils ont été faits.
  const queue = useRef(Promise.resolve());
  const send = useCallback((gesture) => {
    const sent = queue.current.then(async () => {
      try {
        const response = await fetch("/api/tele", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(gesture),
          ...(AbortSignal.timeout ? { signal: AbortSignal.timeout(8000) } : {}),
        });
        if (!response.ok) throw new Error(String(response.status));
        const next = await response.json();
        setState({ online: true, ...next });
        return true;
      } catch {
        setState((old) => ({ ...old, online: false }));
        return false;
      }
    });
    queue.current = sent;
    return sent;
  }, []);
  return { ...state, send };
}

/** Garde l'écran allumé pendant la partie, quand l'appareil le permet. */
export function useAwake() {
  useEffect(() => {
    let lock;
    const keep = async () => {
      try {
        if (document.visibilityState === "visible" && (!lock || lock.released)) lock = await navigator.wakeLock?.request("screen");
      } catch {}
    };
    keep();
    document.addEventListener("visibilitychange", keep);
    return () => {
      document.removeEventListener("visibilitychange", keep);
      lock?.release?.().catch(() => {});
    };
  }, []);
}
