import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { counters } from "@/db/schema";

/** Adds one to a counter and says whether it is still within the limit. */
export async function allow(key: string, limit: number, windowSeconds: number) {
  const db = await getDb();
  const expiresAt = new Date(Date.now() + windowSeconds * 1000);
  const [row] = await db.insert(counters).values({ key, count: 1, expiresAt })
    .onConflictDoUpdate({
      target: counters.key,
      set: {
        count: sql`case when ${counters.expiresAt} < now() then 1 else ${counters.count} + 1 end`,
        expiresAt: sql`case when ${counters.expiresAt} < now() then excluded.expires_at else ${counters.expiresAt} end`,
      },
    })
    .returning({ count: counters.count });
  return row!.count <= limit;
}

export async function giveBack(key: string) {
  const db = await getDb();
  await db.update(counters).set({ count: sql`greatest(${counters.count} - 1, 0)` })
    .where(sql`${counters.key} = ${key}`);
}
