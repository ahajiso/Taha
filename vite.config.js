import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "vite";

const read = (path) => readFileSync(new URL(path, import.meta.url));
/** Écrit /sw.js avec la liste exacte des fichiers de cette version. */
function serviceWorker() {
  return {
    name: "service-worker",
    apply: "build",
    enforce: "post",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const icons = readdirSync(new URL("public/icons", import.meta.url)).sort().map((f) => `icons/${f}`);
        const voices = readdirSync(new URL("public/voix", import.meta.url)).filter((f) => f.endsWith(".mp3")).sort();
        const source = String(read("src/sw.js"));
        const version = createHash("sha256").update(source);
        for (const name of Object.keys(bundle).sort())
          version.update(name).update(bundle[name].type === "chunk" ? bundle[name].code : bundle[name].source);
        const extras = ["manifest.webmanifest", ...icons];
        for (const name of extras) version.update(name).update(read(`public/${name}`));
        // Le nom d'une voix dépend de son texte : seul le contenu signale un nouvel enregistrement.
        const voiceVersion = createHash("sha256");
        for (const name of voices) voiceVersion.update(name).update(read(`public/voix/${name}`));
        const files = Object.keys(bundle).filter((f) => !f.endsWith(".html") && !f.endsWith(".map"));
        const values = {
          __FICHIERS__: JSON.stringify(["/", ...[...files, ...extras].map((f) => `/${f}`)]),
          __VERSION__: version.digest("hex").slice(0, 12),
          __VOIX__: JSON.stringify(voices.map((f) => f.slice(0, -4))),
          __VERSION_VOIX__: voiceVersion.digest("hex").slice(0, 12),
        };
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: source.replace(/__(FICHIERS|VERSION|VOIX|VERSION_VOIX)__/g, (key) => values[key]),
        });
      },
    },
  };
}
/** /tele ouvre tele.html, comme le fait Caddy sur le Mac. */
function tvPage() {
  const rewrite = (req, _, next) => {
    if (/^\/tele(\?|$)/.test(req.url)) req.url = req.url.replace("/tele", "/tele.html");
    next();
  };
  return {
    name: "page-tele",
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  };
}
export default defineConfig({
  plugins: [serviceWorker(), tvPage()],
  build: {
    // Les télés gardent longtemps un navigateur ancien.
    target: ["chrome74", "safari14", "firefox78"],
    rollupOptions: { input: ["index.html", "tele.html"] },
  },
  server: {
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.TAHA_API_PORT || 3000}`,
        changeOrigin: false,
      },
    },
  },
});
