import { createJourneyPlan, diversifyJourneyPlan, journeyThemePlan, todayJourneyPlan } from "./foundations.js";
import { dailyMission, dayKey } from "./daily.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { emptyProgress, STORAGE_KEY, validateProgress } from "./progress.js";
const CACHE_KEY = "taha-server-cache-v1";
export const LOGIN_KEY = "taha-connexion-demandee";
const BUILDS_KEY = "taha-pending-constructions-v1";
const PENDING_KEY = "taha-pending-attempts-v1";
const UNREACHABLE = "L’appli n’arrive pas à joindre la maison. Demande à un adulte de vérifier Tailscale.";
/** Le serveur n'a pas répondu, ou pas lui-même : l'appareil peut continuer seul. */
class UnreachableError extends Error {}
const sameBuild = (a, b) => a.day === b.day && a.object === b.object;
function localRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? validateProgress(JSON.parse(raw)) : fallback;
  } catch {
    return fallback;
  }
}
export function useProgress() {
  const [progress, setProgress] = useState(() =>
    localRead(CACHE_KEY, emptyProgress()),
  );
  const [ready, setReady] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [status, setStatus] = useState("loading");
  const [warning, setWarning] = useState("");
  const [legacy, setLegacy] = useState(() => localRead(STORAGE_KEY, null));
  const server = useRef({
    revision: -1,
    progress: localRead(CACHE_KEY, emptyProgress()),
  });
  const pending = useRef(localRead(PENDING_KEY, emptyProgress()).attempts);
  const builds = useRef(localRead(BUILDS_KEY, emptyProgress()).constructions || []);
  const waiting = () => pending.current.length + builds.current.length;
  const flushing = useRef(null);
  const storageProblem = useRef(false);
  const [pendingCount, setPendingCount] = useState(waiting);
  const publish = useCallback(() => {
    const data = server.current.progress;
    const ids = new Set(data.attempts.map((a) => a.id));
    const built = data.constructions || [];
    setProgress({
      ...data,
      constructions: [...built, ...builds.current.filter((b) => !built.some((c) => sameBuild(b, c)))],
      attempts: [
        ...data.attempts,
        ...pending.current.filter((a) => !ids.has(a.id)),
      ],
    });
    setPendingCount(waiting());
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      localStorage.setItem(
        PENDING_KEY,
        JSON.stringify({ ...emptyProgress(), attempts: pending.current }),
      );
      localStorage.setItem(
        BUILDS_KEY,
        JSON.stringify({ ...emptyProgress(), constructions: builds.current }),
      );
    } catch {
      storageProblem.current = true;
      setWarning(
        "La copie de secours de ce navigateur est inaccessible. En cas de coupure du serveur, gardez la page ouverte et exportez les progrès avant de quitter.",
      );
    }
  }, []);
  const accept = useCallback(
    (payload) => {
      if (payload.revision >= server.current.revision)
        server.current = {
          revision: payload.revision,
          progress: validateProgress(payload.progress),
        };
      publish();
    },
    [publish],
  );
  async function request(path, method = "GET", body, patience = 12000) {
    const response = await fetch(`/api/${path}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(patience),
    }).catch(() => {
      throw new UnreachableError(UNREACHABLE);
    });
    setNeedsLogin(response.status === 401);
    let data;
    try {
      data = await response.json();
    } catch {
      if (response.status === 401)
        throw new Error("Le mot de passe est redemandé. Ferme l’appli puis rouvre-la avec un adulte.");
      throw new UnreachableError(UNREACHABLE);
    }
    if (response.status >= 500) throw new UnreachableError(data.error || UNREACHABLE);
    if (!response.ok)
      throw new Error(data.error || "Le serveur du carnet est indisponible.");
    return data;
  }
  const flush = useCallback(async () => {
    if (flushing.current) return flushing.current;
    const work = (async () => {
      try {
        setStatus("saving");
        while (pending.current.length) {
          const attempt = pending.current[0];
          const payload = await request("attempts", "POST", { attempt });
          pending.current = pending.current.filter((a) => a.id !== attempt.id);
          accept(payload);
        }
        while (builds.current.length) {
          const construction = builds.current[0];
          const payload = await request("constructions", "POST", { construction });
          builds.current = builds.current.filter((b) => !sameBuild(b, construction));
          accept(payload);
        }
        setStatus("saved");
        return true;
      } catch {
        setStatus("offline");
        publish();
        return false;
      }
    })();
    flushing.current = work;
    try {
      return await work;
    } finally {
      flushing.current = null;
    }
  }, [accept, publish]);
  const refresh = useCallback(async () => {
    try {
      accept(await request("progress"));
      setReady(true);
      try {
        sessionStorage.removeItem(LOGIN_KEY);
      } catch {}
      if (waiting()) await flush();
      else setStatus("saved");
    } catch {
      setStatus("offline");
      setReady(true);
    }
  }, [accept, flush]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) validateProgress(JSON.parse(raw));
    } catch {
      setWarning(
        "La sauvegarde locale est illisible ou inaccessible. Elle a été préservée. Vous pouvez importer une sauvegarde valide depuis l’espace parent.",
      );
    }
    refresh();
    // Mac injoignable : ne pas faire attendre l'enfant si l'appareil a déjà une copie du carnet.
    const impatience = setTimeout(() => {
      if (localRead(CACHE_KEY, null)) setReady(true);
    }, 4000);
    const interval = setInterval(refresh, 15000);
    const foreground = () => {
      if (document.visibilityState !== "hidden") refresh();
    };
    window.addEventListener("focus", foreground);
    window.addEventListener("online", foreground);
    document.addEventListener("visibilitychange", foreground);
    return () => {
      clearInterval(interval);
      clearTimeout(impatience);
      window.removeEventListener("focus", foreground);
      window.removeEventListener("online", foreground);
      document.removeEventListener("visibilitychange", foreground);
    };
  }, [refresh]);
  const saveAttempt = async (attempt) => {
    if (!pending.current.some((a) => a.id === attempt.id))
      pending.current.push(attempt);
    publish();
    const saved = await flush();
    return { saved, durable: !storageProblem.current };
  };
  const saveConstruction = async (construction) => {
    if (!builds.current.some((b) => sameBuild(b, construction)))
      builds.current.push(construction);
    publish();
    await flush();
  };
  const startDaily = async (extra = false) => {
    try {
      const payload = await request("daily", "POST", { extra });
      accept(payload);
      setStatus("saved");
      return dailyMission(payload.plan);
    } catch (error) {
      const plan = server.current.progress.dailyPlans
        ?.filter(
          (p) =>
            p.day === dayKey() &&
            p.questionIds.length === 8 &&
            (extra ? p.round > 0 : p.round === 0),
        )
        .find(
          (p) =>
            !extra ||
            !server.current.progress.attempts.some(
              (a) =>
                a.missionId === "daily-v1" &&
                a.day === p.day &&
                a.round === p.round,
            ),
        );
      if (plan) return dailyMission(plan);
      throw error;
    }
  };
  const startAtelier = async (theme) => {
    try {
      const payload = await request("atelier", "POST", { theme }, 5000);
      accept(payload);
      return dailyMission(payload.plan);
    } catch (error) {
      if (!(error instanceof UnreachableError)) throw error;
      // Sans le serveur, l'appareil prépare le même parcours ; le carnet l'adopte à la première étape reçue.
      const { progress: known, revision } = server.current;
      const attempts = [...known.attempts, ...pending.current];
      const plans = known.dailyPlans || [];
      const fresh = createJourneyPlan(dayKey(), known.foundationLevel || 1, attempts);
      const saved = plans.find((p) => p.day === fresh.day && p.round === fresh.round);
      const plan = diversifyJourneyPlan(todayJourneyPlan(saved, fresh), attempts);
      server.current = { revision, progress: { ...known, dailyPlans: [...plans.filter((p) => p !== saved), plan] } };
      publish();
      setStatus("offline");
      return dailyMission(journeyThemePlan(plan, theme));
    }
  };
  const setFoundationLevel = async (level) => {
    accept(await request("learning-level", "PATCH", { level }));
  };
  const rename = async (name) => {
    accept(await request("profile", "PATCH", { name }));
    setStatus("saved");
  };
  const replace = async (data, expectedRevision) => {
    if (waiting())
      throw new Error(
        "Attendez l’enregistrement des sessions en attente avant de remplacer le carnet.",
      );
    accept(
      await request("progress", "PUT", { progress: data, expectedRevision }),
    );
    setStatus("saved");
  };
  const migrate = async () => {
    if (!legacy) return;
    for (const attempt of legacy.attempts)
      if (!pending.current.some((a) => a.id === attempt.id))
        pending.current.push(attempt);
    publish();
    if (await flush()) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      setLegacy(null);
    }
  };
  return {
    progress,
    ready,
    status,
    warning,
    legacy,
    pendingCount,
    revision: server.current.revision,
    needsLogin,
    saveAttempt,
    saveConstruction,
    startDaily,
    startAtelier,
    setFoundationLevel,
    rename,
    replace,
    migrate,
    retry: refresh,
  };
}
