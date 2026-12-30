import "server-only";
import { and, eq, exists, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { cache } from "react";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { getDb } from "@/db";
import { pushDevices, settings, users } from "@/db/schema";
import { SITE } from "./constants";
import { addDays, today } from "./dates";
import { reminderFor, type Message } from "./reminder";

/** The site makes its own signing keys the first time and keeps them, because new keys would cut off every phone. */
const keys = cache(async () => {
  const db = await getDb();
  const find = async () => (await db.select().from(settings).where(eq(settings.key, "push_keys")))[0];
  let row = await find();
  if (!row) {
    await db.insert(settings).values({ key: "push_keys", value: JSON.stringify(generateVAPIDKeys()) }).onConflictDoNothing();
    row = await find();
  }
  return JSON.parse(row!.value) as { publicKey: string; privateKey: string };
});

export const publicKey = async () => (await keys()).publicKey;

type Device = typeof pushDevices.$inferSelect;

async function send(devices: Device[], message: Message) {
  if (!devices.length) return 0;
  const signing = await keys();
  const vapidDetails = { subject: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://example.com", ...signing };
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(devices.map(async (d) => {
    try {
      await sendNotification(
        { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(message),
        { vapidDetails, TTL: 6 * 3600, timeout: 10_000 },
      );
      sent++;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) gone.push(d.endpoint);
      else console.error(`${SITE.short} push failed`, status ?? (error as Error).message);
    }
  }));
  if (gone.length) await (await getDb()).delete(pushDevices).where(inArray(pushDevices.endpoint, gone));
  return sent;
}

export async function notify(userId: string, message: Message) {
  const db = await getDb();
  return send(await db.select().from(pushDevices).where(eq(pushDevices.userId, userId)), message);
}

/**
 * Reminds members who asked for it and have not studied today, once a day at most.
 * After two weeks away it stops, because by then it is only noise.
 */
export async function remindEveryone() {
  const db = await getDb();
  const day = today();
  const cutoff = addDays(day, -14);
  let sent = 0;
  for (;;) {
    const due = db.select({ id: users.id }).from(users).where(and(
      eq(users.suspended, false),
      or(isNull(users.remindedOn), lt(users.remindedOn, day)),
      or(isNull(users.lastStudyDay), lt(users.lastStudyDay, day)),
      or(gte(users.lastStudyDay, cutoff), gte(users.createdAt, sql`now() - interval '14 days'`)),
      exists(db.select({ one: sql`1` }).from(pushDevices).where(eq(pushDevices.userId, users.id))),
    )).limit(50).for("update", { skipLocked: true });
    // Marked before sending, so two runs at once cannot remind the same person twice.
    const batch = await db.update(users).set({ remindedOn: day }).where(inArray(users.id, due))
      .returning({ id: users.id, streak: users.streak, restDays: users.restDays, lastStudyDay: users.lastStudyDay });
    if (!batch.length) return sent;
    const devices = await db.select().from(pushDevices).where(inArray(pushDevices.userId, batch.map((u) => u.id)));
    const counts = await Promise.all(batch.map((u) => send(devices.filter((d) => d.userId === u.id), reminderFor(u, day))));
    sent += counts.reduce((a, b) => a + b, 0);
  }
}
