import {
  createJourneyPlan,
  diversifyJourneyPlan,
  journeyThemePlan,
  foundationLabel,
  isCurrentJourneyPlan,
} from "../src/foundations.js";
import pg from "pg";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { emptyProgress, validateProgress } from "../src/progress.js";
import { DAILY_ID, createDailyPlan, dayKey } from "../src/daily.js";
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
        if (clean.missionId === DAILY_ID) {
          const isHands = clean.questionIds.length === 1;
          const plan = isHands
            ? progress.dailyPlans?.find(
                (p) =>
                  p.day === clean.day &&
                  p.round === clean.round &&
                  p.questionIds.includes(clean.questionIds[0]),
              )
            : createDailyPlan(progress, clean.day, clean.round);
          if (
            !plan ||
            (!isHands &&
              JSON.stringify(plan.questionIds) !==
                JSON.stringify(clean.questionIds))
          )
            throw new ConflictError(
              "Cette séance ne correspond pas au carnet. Rechargez la page.",
            );
        }
        const existing = progress.attempts.find((a) => a.id === clean.id);
        if (existing) {
          if (
            JSON.stringify(existing.questionIds) !==
              JSON.stringify(clean.questionIds) ||
            existing.missionId !== clean.missionId ||
            existing.date !== clean.date ||
            JSON.stringify(existing.responses) !==
              JSON.stringify(clean.responses) ||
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
    /** Un objet du jour assemblé ; l'envoyer deux fois ne change rien. */
    addConstruction(construction) {
      const [clean] = validateProgress({
        ...emptyProgress(),
        constructions: [construction],
      }).constructions;
      return change(({ progress }) => {
        const built = progress.constructions || [];
        if (built.some((c) => c.day === clean.day && c.object === clean.object))
          return null;
        return { ...progress, constructions: [...built, clean] };
      });
    },
    daily(extra = false) {
      const day = dayKey();
      return change(({ progress }) => {
        let round = 0;
        const plans = (progress.dailyPlans || []).filter(
          (p) => p.questionIds.length === 8,
        );
        const completed = progress.attempts.filter(
          (a) =>
            a.missionId === DAILY_ID &&
            a.day === day &&
            a.questionIds.length === 8,
        );
        if (extra) {
          if (!completed.some((a) => a.round === 0))
            throw new ConflictError("Termine d’abord l’aventure du jour.");
          const unfinished = plans
            .filter(
              (p) =>
                p.day === day &&
                p.round > 0 &&
                !completed.some((a) => a.round === p.round),
            )
            .sort((a, b) => a.round - b.round)[0];
          round =
            unfinished?.round ??
            Math.max(
              0,
              ...plans.filter((p) => p.day === day).map((p) => p.round),
              ...completed.map((a) => a.round),
            ) + 1;
          if (round > 9)
            throw new ConflictError(
              "Dix aventures pour aujourd’hui, c’est déjà beaucoup ! À demain pour la suite.",
            );
        }
        const plan = createDailyPlan(progress, day, round);
        if (plans.some((p) => p.day === day && p.round === round)) return null;
        return {
          ...progress,
          dailyPlans: [...(progress.dailyPlans || []), plan],
        };
      }).then((result) => {
        const plans = result.progress.dailyPlans.filter(
          (p) => p.day === day && p.questionIds.length === 8,
        );
        const completed = result.progress.attempts.filter(
          (a) =>
            a.missionId === DAILY_ID &&
            a.day === day &&
            a.questionIds.length === 8,
        );
        const plan = extra
          ? plans
              .filter(
                (p) =>
                  p.round > 0 && !completed.some((a) => a.round === p.round),
              )
              .sort((a, b) => a.round - b.round)[0]
          : plans.find((p) => p.round === 0);
        return { ...result, plan };
      });
    },
    atelier(theme) {
      if (!foundationLabel(theme)) throw new Error("Activité invalide.");
      const day = dayKey();
      return change(({ progress }) => {
        const plan = createJourneyPlan(day, progress.foundationLevel || 1, progress.attempts);
        const existing = progress.dailyPlans?.find(p => p.day === day && p.round === plan.round);
        if (!existing) return { ...progress, dailyPlans: [...(progress.dailyPlans || []), plan] };
        if (!isCurrentJourneyPlan(existing))
          return { ...progress, dailyPlans: progress.dailyPlans.map(p => p === existing ? plan : p) };
        const repaired = diversifyJourneyPlan(existing, progress.attempts);
        if (JSON.stringify(repaired) === JSON.stringify(existing)) return null;
        return { ...progress, dailyPlans: progress.dailyPlans.map(p => p === existing ? repaired : p) };
      }).then((result) => {
        const full = result.progress.dailyPlans.find(
          (p) =>
            p.day === day &&
            p.round === 199 + (result.progress.foundationLevel || 1),
        );

        return {
          ...result,
          plan: journeyThemePlan(full, theme),
        };
      });
    },
    foundationLevel(level) {
      if (![1, 2, 3].includes(level)) throw new Error("Palier invalide.");
      return change(({ progress }) => ({
        ...progress,
        foundationLevel: level,
      }));
    },
    /** Le prénom de l'enfant ; ceux des copains et les accords ne changent que s'ils sont envoyés. */
    rename({ name, feminine, friends }) {
      const { version, attempts, ...clean } = validateProgress({
        ...emptyProgress(),
        name,
        feminine,
        friends,
      });
      return change(({ progress }) => ({ ...progress, ...clean }));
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
