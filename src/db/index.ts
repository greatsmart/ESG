import "server-only";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;
const store = globalThis as unknown as { esgDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const [{ drizzle }, { openPool }] = await Promise.all([
      import("drizzle-orm/node-postgres"),
      import("./pool"),
    ]);
    return drizzle(openPool(url), { schema });
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set.");
  const { openLocal } = await import("./local");
  return openLocal();
}

export function getDb(): Promise<Db> {
  store.esgDb ??= connect().catch((error) => {
    store.esgDb = undefined;
    throw error;
  });
  return store.esgDb;
}
