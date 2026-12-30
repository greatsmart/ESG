"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { pushDevices } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { allow } from "@/lib/limits";
import { isPushAddress } from "@/lib/reminder";

const device = z.object({
  endpoint: z.string().max(1000).refine(isPushAddress),
  keys: z.object({ p256dh: z.string().regex(/^[\w-]{80,100}$/), auth: z.string().regex(/^[\w-]{20,30}$/) }),
});

export async function turnOnReminders(subscription: unknown) {
  const user = await requireUser();
  const parsed = device.safeParse(subscription);
  if (!parsed.success || !(await allow(`push:${user.id}`, 20, 3600))) return false;
  const { endpoint, keys } = parsed.data;
  const db = await getDb();
  // A shared phone belongs to whoever turned reminders on last.
  await db.insert(pushDevices).values({ endpoint, userId: user.id, ...keys })
    .onConflictDoUpdate({ target: pushDevices.endpoint, set: { userId: user.id, ...keys } });
  return true;
}

export async function turnOffReminders(endpoint: string) {
  const user = await requireUser();
  await (await getDb()).delete(pushDevices).where(and(eq(pushDevices.endpoint, String(endpoint)), eq(pushDevices.userId, user.id)));
}
