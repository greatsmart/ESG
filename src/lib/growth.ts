import "server-only";
import { countDistinct, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { pushDevices, users } from "@/db/schema";

/** Whether people join, and whether they stay. */
export async function growth() {
  const db = await getDb();
  const recent = sql`${users.createdAt} > now() - interval '7 days'`;
  const old = sql`${users.createdAt} between now() - interval '60 days' and now() - interval '7 days'`;
  const [[people], [devices]] = await Promise.all([
    db.select({
      joined: sql<number>`count(*) filter (where ${recent})::int`,
      invited: sql<number>`count(*) filter (where ${recent} and ${users.invitedBy} is not null)::int`,
      old: sql<number>`count(*) filter (where ${old})::int`,
      kept: sql<number>`count(*) filter (where ${old} and ${users.lastStudyDay} >= (${users.createdAt} at time zone 'Africa/Lagos')::date + 7)::int`,
    }).from(users),
    db.select({ n: countDistinct(pushDevices.userId) }).from(pushDevices),
  ]);
  return { ...people!, reminded: devices!.n };
}
