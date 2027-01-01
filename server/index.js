import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createStore, ConflictError } from "./store.js";
import { createTele, GroupError } from "./tele.js";
export async function createApp() {
  const store = await createStore();
  const tele = createTele();
  const server = createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(body));
    };
    try {
      const { pathname: path, searchParams } = new URL(req.url, "http://localhost");
      if (req.method === "GET" && path === "/api/health") {
        await store.health();
        return send(200, { status: "ok" });
      }
      if (req.method === "GET" && path === "/api/progress")
        return send(200, await store.read());
      if (req.method === "GET" && path === "/api/tele")
        return tele.follow(req, res, searchParams.has("ecran"), req.headers["x-taha-porte"], searchParams.get("cle") || "");
      if (!["POST", "PATCH", "PUT"].includes(req.method))
        return send(404, { error: "Route inconnue." });
      if (req.headers["sec-fetch-site"] === "cross-site")
        return send(403, { error: "Origine refusée." });
      if (
        req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host
      )
        return send(403, { error: "Origine refusée." });
      if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || ""))
        return send(415, { error: "Un contenu JSON est requis." });
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32 * 1024 * 1024)
          return send(413, { error: "Cette sauvegarde est trop volumineuse." });
        chunks.push(chunk);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      if (req.method === "POST" && path === "/api/tele")
        return send(200, tele.act(body));
      if (req.method === "POST" && path === "/api/atelier")
        return send(200, await store.atelier(body.theme));
      if (req.method === "PATCH" && path === "/api/learning-level")
        return send(200, await store.foundationLevel(body.level));
      if (req.method === "POST" && path === "/api/daily")
        return send(200, await store.daily(body.extra === true));
      if (req.method === "POST" && path === "/api/attempts")
        return send(200, await store.addAttempt(body.attempt));
      if (req.method === "POST" && path === "/api/constructions")
        return send(200, await store.addConstruction(body.construction));
      if (req.method === "PATCH" && path === "/api/profile")
        return send(200, await store.rename(body.name));
      if (req.method === "PUT" && path === "/api/progress")
        return send(
          200,
          await store.replace(body.progress, body.expectedRevision),
        );
      send(404, { error: "Route inconnue." });
    } catch (error) {
      if (error instanceof ConflictError)
        return send(409, { error: error.message });
      if (
        error instanceof SyntaxError ||
        error instanceof TypeError ||
        error instanceof GroupError ||
        /sauvegarde|activité invalide|Activité invalide|Palier invalide/.test(
          error.message,
        )
      )
        return send(400, { error: "Les données reçues ne sont pas valides." });
      console.error("Une opération sur le carnet a échoué.");
      send(500, {
        error:
          "Le carnet ne peut pas être enregistré pour le moment. Réessayez.",
      });
    }
  });
  server.requestTimeout = 30000;
  return { server, store, tele };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const { server, store, tele } = await createApp();
  const port = Number(process.env.TAHA_API_PORT || 3000);
  server.listen(port, process.env.TAHA_API_HOST || "127.0.0.1", () =>
    console.log(`Carnet disponible sur le port ${port}.`),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () => {
      // Les flux ouverts empêcheraient le serveur de s'arrêter.
      tele.close();
      server.close(async () => {
        await store.close();
        process.exit(0);
      });
    });
}
