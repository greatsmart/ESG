import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import { seed } from "./seed";

/** A Postgres that lives in ./.data, so the site runs on a laptop with nothing to install. */
export async function openLocal() {
  const dir = process.env.LOCAL_DB_DIR ?? ".data/db";
  mkdirSync(dir, { recursive: true });
  const db = drizzle(new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder: "drizzle", migrationsSchema: "esg" });
  // Both drivers share the same query builder; only the connection differs.
  const shared = db as unknown as NodePgDatabase<typeof schema>;
  await seed(shared);
  return shared;
}
