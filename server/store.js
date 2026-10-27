import pg from "pg";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { emptyProgress, validateProgress } from "../src/progress.js";
export class ConflictError extends Error {}
export async function createStore() {
  const secretFile =
    process.env.TAHA_DATABASE_PASSWORD_FILE ||
    resolve("deploy/secrets/database-password");
  const password =
    process.env.PGPASSWORD || readFileSync(secretFile, "utf8").trim();
  const pool = new pg.Pool({
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5433),
    user: process.env.PGUSER || "taha",
    database: process.env.PGDATABASE || "taha",
    password,
    max: 5,
    connectionTimeoutMillis: 5000,
    statement_timeout: 10000,
  });
  pool.on("error", () =>
    console.error(
      "Connexion PostgreSQL interrompue ; une reconnexion sera tentée.",
    ),
  );
  await pool.query(
    "CREATE TABLE IF NOT EXISTS carnet (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, document JSONB NOT NULL)",
  );
  await pool.query(
    "INSERT INTO carnet VALUES (1, 0, $1) ON CONFLICT (id) DO NOTHING",
    [JSON.stringify(emptyProgress())],
  );
  const decode = (row) => ({
    revision: row.revision,
    progress: validateProgress(row.document),
  });
  const read = async () =>
    decode(
      (await pool.query("SELECT revision, document FROM carnet WHERE id=1"))
        .rows[0],
    );
  const change = async (fn) => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const current = decode(
        (
          await client.query(
            "SELECT revision, document FROM carnet WHERE id=1 FOR UPDATE",
          )
        ).rows[0],
      );
      const updated = fn(current);
      let result = current;
      if (updated) {
        const data = validateProgress(updated);
        result = decode(
          (
            await client.query(
              "UPDATE carnet SET revision=revision+1, document=$1 WHERE id=1 RETURNING revision, document",
              [JSON.stringify(data)],
            )
          ).rows[0],
        );
      }
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  };
  return {
    read,
    health() {
      return pool.query("SELECT 1");
    },
    addAttempt(attempt) {
      const clean = validateProgress({
        ...emptyProgress(),
        attempts: [attempt],
      }).attempts[0];
      return change(({ progress }) => {
        const existing = progress.attempts.find((a) => a.id === clean.id);
        if (existing) {
          if (
            existing.missionId !== clean.missionId ||
            existing.date !== clean.date ||
            JSON.stringify(existing.answers) !== JSON.stringify(clean.answers)
          )
            throw new ConflictError(
              "Cet identifiant de session existe déjà avec des réponses différentes.",
            );
          return null;
        }
        return { ...progress, attempts: [...progress.attempts, clean] };
      });
    },
    rename(name) {
      const clean = validateProgress({ ...emptyProgress(), name }).name;
      return change(({ progress }) => ({ ...progress, name: clean }));
    },
    replace(progress, revision) {
      const clean = validateProgress(progress);
      return change((current) => {
        if (!Number.isSafeInteger(revision) || current.revision !== revision)
          throw new ConflictError(
            "Le carnet a changé sur un autre appareil. Rechargez les progrès puis ouvrez à nouveau la sauvegarde avant de confirmer son remplacement.",
          );
        return clean;
      });
    },
    close() {
      return pool.end();
    },
  };
}
