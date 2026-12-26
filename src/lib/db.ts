import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

// NETLIFY_DB_URL is set by Netlify when the project has its own database.
const databaseUrl = process.env.DATABASE_URL?.trim() || process.env.NETLIFY_DB_URL?.trim() || "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "" || process.env.HOST_GATE === "on";
const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
  dbReady?: Promise<void>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    if (!cache.dbPool) {
      cache.dbPool = new pg.Pool({ connectionString: databaseUrl, max: 5 });
      // The database sleeps when idle and drops its connections. Without this, that crashes the app.
      cache.dbPool.on("error", (error) => console.error("Idle database connection closed:", error.message));
    }
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new Error("DATABASE_URL is not set: connect a database to this host and publish again");
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

export async function sqlOne<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await sql<T>(text, params);
  return rows[0] ?? null;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite");
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name),
    );
    const files = (await readdir("migrations").catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
    for (const file of files.filter((f) => !done.has(f))) {
      const migration = await readFile(`migrations/${file}`, "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

export async function ensureDb(): Promise<void> {
  cache.dbReady ??= (async () => {
    await sql("select 1");
    const { seedClub } = await import("./seed");
    await seedClub();
  })().catch((error: unknown) => {
    cache.dbReady = undefined;
    throw error;
  });
  await cache.dbReady;
}
