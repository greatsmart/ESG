import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { sessions, users, type Role, type User } from "@/db/schema";

const COOKIE = "esg_session";
const SESSION_DAYS = 60;
const STAFF_DAYS = 7;

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key)));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await derive(password, salt)).toString("base64")}`;
}

// Checked when an email is unknown, so both cases take the same time.
const DECOY = `${Buffer.alloc(16).toString("base64")}:${Buffer.alloc(64).toString("base64")}`;

export async function checkPassword(password: string, stored: string | undefined) {
  const [salt, key] = (stored ?? DECOY).split(":").map((part) => Buffer.from(part, "base64"));
  const matches = timingSafeEqual(await derive(password, salt!), key!);
  return stored !== undefined && matches;
}

export function secretsMatch(a: string, b: string) {
  return timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
}

export async function startSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const db = await getDb();
  await db.insert(sessions).values({ tokenHash: sha256(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires: expiresAt,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await getDb()).delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  jar.delete(COOKIE);
}

/**
 * The member behind this request. A moderator or admin counts as a plain member until this device has given a
 * two-step code in the last week, so a stolen password alone opens no staff powers anywhere on the site.
 */
export type Me = User & { staffRole: Role; sessionHash: string };

export const currentUser = cache(async (): Promise<Me | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const [row] = await db.select({ user: users, twoStepAt: sessions.twoStepAt }).from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())));
  if (!row || row.user.suspended) return null;
  const proven = row.twoStepAt && row.twoStepAt.getTime() > Date.now() - STAFF_DAYS * 86_400_000;
  return { ...row.user, role: proven ? row.user.role : "member", staffRole: row.user.role, sessionHash: sha256(token) };
});

export async function requireUser() {
  return (await currentUser()) ?? redirect("/login");
}

export const isStaff = (user: Pick<User, "role">) => user.role !== "member";

export async function requireStaff() {
  const user = await requireUser();
  if (isStaff(user)) return user;
  redirect(user.staffRole === "member" ? "/home" : "/two-step");
}
