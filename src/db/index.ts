import "server-only";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;
const store = globalThis as unknown as { esgDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const [{ drizzle }, { default: postgres }] = await Promise.all([
      import("drizzle-orm/postgres-js"),
      import("postgres"),
    ]);
    // prepare: false keeps this working behind transaction poolers such as Supabase's.
    return drizzle(postgres(url, { prepare: false, max: 5 }), { schema });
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
