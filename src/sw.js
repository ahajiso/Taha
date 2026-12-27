// Garde l'appli et ses voix sur l'appareil. vite.config.js remplace les constantes à la compilation.
// Le carnet (/api) n'est jamais intercepté ni copié ici : useProgress.js s'en charge.
const FILES = __FICHIERS__;
const SHELL = "appli-__VERSION__";
const VOICE_NAMES = __VOIX__;
const VOICES = "voix-__VERSION_VOIX__";
// Au-delà, le Mac est considéré comme injoignable et la copie de l'appareil prend le relais.
const PATIENCE = 4000;
const known = new Set(FILES);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await cache.addAll(FILES.map((url) => new Request(url, { cache: "reload" })));
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (/^(appli|voix)-/.test(key) && key !== SHELL && key !== VOICES) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

async function openPage(request) {
  const copy = await (await caches.open(SHELL)).match("/");
  try {
    const response = await fetch(request, copy ? { signal: AbortSignal.timeout(PATIENCE) } : {});
    // Safari ne demande pas le mot de passe pour une page fournie par un service worker :
    // cette adresse n'est pas interceptée, le navigateur le demande donc lui-même.
    if (response.status === 401) return Response.redirect("/?connexion", 302);
    return response.status >= 500 && copy ? copy : response;
  } catch (error) {
    if (copy) return copy;
    throw error;
  }
}
async function openFile(path, request) {
  return (await (await caches.open(SHELL)).match(path)) || fetch(request);
}

const downloads = new Map();
async function voice(path) {
  const cache = await caches.open(VOICES);
  const copy = await cache.match(path);
  if (copy) return copy;
  if (!downloads.has(path))
    downloads.set(
      path,
      (async () => {
        try {
          // Toujours le fichier entier, même si le lecteur n'en demande qu'un morceau.
          const response = await fetch(path);
          if (response.status === 200) await cache.put(path, response.clone()).catch(() => {});
          return response;
        } finally {
          downloads.delete(path);
        }
      })(),
    );
  return (await downloads.get(path)).clone();
}
async function playVoice(path, range) {
  const response = await voice(path);
  const wanted = /^bytes=(\d+)-(\d*)$/.exec(range || "");
  if (response.status !== 200 || !wanted) return response;
  // Safari exige une réponse partielle pour lire un son.
  const bytes = await response.arrayBuffer();
  const start = Number(wanted[1]);
  const end = Math.min(wanted[2] ? Number(wanted[2]) : Infinity, bytes.byteLength - 1);
  if (start > end)
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${bytes.byteLength}` } });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${bytes.byteLength}`,
    },
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    if (url.pathname === "/" && !url.searchParams.has("connexion")) event.respondWith(openPage(request));
  } else if (known.has(url.pathname) && url.pathname !== "/") {
    event.respondWith(openFile(url.pathname, request));
  } else if (url.pathname.startsWith("/voix/") && !url.search) {
    event.respondWith(playVoice(url.pathname, request.headers.get("range")));
  }
});

// L'appli installée demande toutes les voix d'avance ; un téléchargement interrompu reprend à la visite suivante.
self.addEventListener("message", (event) => {
  if (event.data !== "garder-les-voix") return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VOICES);
      const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
      const missing = VOICE_NAMES.map((name) => `/voix/${name}.mp3`).filter((path) => !have.has(path));
      const worker = async () => {
        while (missing.length) {
          const response = await voice(missing.shift());
          if (response.status !== 200) missing.length = 0;
        }
      };
      await Promise.all([worker(), worker(), worker()]).catch(() => {});
    })(),
  );
});
