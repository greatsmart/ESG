import "server-only";
import { randomInt } from "node:crypto";
import { and, count, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { users, type User } from "@/db/schema";

const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";

/** The member's own invite code, made the first time it is needed. */
export async function inviteCode(user: User): Promise<string> {
  if (user.inviteCode) return user.inviteCode;
  const db = await getDb();
  const made = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
  await db.update(users).set({ inviteCode: made }).where(and(eq(users.id, user.id), isNull(users.inviteCode)));
  const [row] = await db.select({ code: users.inviteCode }).from(users).where(eq(users.id, user.id));
  return row?.code ?? made;
}

export async function inviterFor(code: unknown) {
  if (typeof code !== "string" || !/^[a-z0-9]{8}$/.test(code)) return null;
  const [row] = await (await getDb()).select({ id: users.id, name: users.name }).from(users)
    .where(and(eq(users.inviteCode, code), eq(users.suspended, false)));
  return row ?? null;
}

/** Friends who joined with this member's link and have studied at least once. */
export async function invitedCount(userId: string) {
  const [row] = await (await getDb()).select({ n: count() }).from(users)
    .where(and(eq(users.invitedBy, userId), gt(users.studyDays, 0)));
  return row!.n;
}
