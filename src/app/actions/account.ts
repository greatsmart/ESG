"use server";

import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { getDb } from "@/db";
import { resetTokens, sessions, users } from "@/db/schema";
import {
  checkPassword, currentUser, endSession, hashPassword, requireUser, secretsMatch, sha256, startSession,
} from "@/lib/auth";
import { isUniversity, STUDENT_TRACKS, SUBJECTS } from "@/lib/constants";
import { forgetPerson } from "@/lib/navon-training";
import { today } from "@/lib/dates";
import { inviterFor } from "@/lib/invites";
import { allow } from "@/lib/limits";
import { keepVisitorDaily } from "@/lib/study";
import { readPlayed } from "@/lib/visitor";

const password = z.string().min(8, "Use at least 8 characters for the password.").max(200);
const profile = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(50, "Use a name of at most 50 characters."),
  track: z.enum(STUDENT_TRACKS as [string, ...string[]], "Choose what you are studying for."),
  subjects: z.array(z.enum(SUBJECTS as [string, ...string[]])).max(12, "Choose at most 12 subjects."),
  course: z.string().trim().max(80, "Keep the course under 80 characters."),
  examDate: z.union([z.literal(""), z.iso.date("Enter a full exam date.")]).transform((v) => v || null),
});

const readProfile = (data: FormData) => ({
  name: data.get("name") ?? "",
  track: data.get("track") ?? "",
  subjects: data.getAll("subjects"),
  course: isUniversity(String(data.get("track"))) ? data.get("course") ?? "" : "",
  examDate: data.get("examDate") ?? "",
});

const visitor = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

export async function signUp(_: FormState, data: FormData): Promise<FormState> {
  const parsed = profile.extend({ email: z.email("Enter a valid email address.").max(200), password })
    .safeParse({ ...readProfile(data), email: String(data.get("email") ?? "").trim().toLowerCase(), password: data.get("password") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  if (!(await allow(`signup:${await visitor()}`, 20, 3600))) return { error: "Too many new accounts from this connection. Try again in an hour." };
  const { password: plain, ...values } = parsed.data;
  const db = await getDb();
  const inviter = await inviterFor(data.get("invite"));
  const [user] = await db.insert(users).values({ ...values, invitedBy: inviter?.id, passwordHash: await hashPassword(plain) })
    .onConflictDoNothing().returning({ id: users.id });
  if (!user) return { error: "This email already has an account. Sign in instead." };
  await startSession(user.id);
  const played = readPlayed(data.get("played"), today());
  // The account exists by now, so a problem here must not look like a failed sign-up.
  if (played) await keepVisitorDaily(db, user.id, played.level, played.answers).catch((error) => console.error("Daily five not kept", error));
  redirect("/home");
}

export async function signIn(_: FormState, data: FormData): Promise<FormState> {
  const email = String(data.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const plain = String(data.get("password") ?? "").slice(0, 200);
  const within = (await allow(`login:${email}`, 10, 900)) && (await allow(`login-ip:${await visitor()}`, 60, 900));
  if (!within) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!(await checkPassword(plain, user?.passwordHash))) return { error: "The email or password is not correct." };
  if (user!.suspended) return { error: "This account is suspended. Message an admin in the WhatsApp group." };
  await startSession(user!.id);
  redirect("/home");
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function saveProfile(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = profile.safeParse(readProfile(data));
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  if (parsed.data.examDate && parsed.data.examDate !== user.examDate && parsed.data.examDate < today()) {
    return { error: "Choose an exam date that has not passed." };
  }
  const db = await getDb();
  await db.update(users).set({ ...parsed.data, onLeaderboard: data.get("onLeaderboard") === "on" })
    .where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  redirect("/profile?saved=1");
}

export async function changePassword(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await allow(`password:${user.id}`, 10, 900))) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  const next = password.safeParse(data.get("next") ?? "");
  if (!next.success) return { error: next.error.issues[0]!.message };
  if (!(await checkPassword(String(data.get("current") ?? ""), user.passwordHash))) return { error: "Your current password is not correct." };
  const db = await getDb();
  await db.update(users).set({ passwordHash: await hashPassword(next.data) }).where(eq(users.id, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await startSession(user.id);
  return { ok: "Password changed. Your other devices are signed out." };
}

export async function resetPassword(token: string, _: FormState, data: FormData): Promise<FormState> {
  const next = password.safeParse(data.get("next") ?? "");
  if (!next.success) return { error: next.error.issues[0]!.message };
  const passwordHash = await hashPassword(next.data);
  const db = await getDb();
  const userId = await db.transaction(async (tx) => {
    const [used] = await tx.delete(resetTokens)
      .where(and(eq(resetTokens.tokenHash, sha256(token)), gt(resetTokens.expiresAt, new Date()))).returning();
    if (!used) return null;
    await tx.update(users).set({ passwordHash }).where(eq(users.id, used.userId));
    await tx.delete(sessions).where(eq(sessions.userId, used.userId));
    return used.userId;
  });
  if (!userId) return { error: "This link has expired or was already used. Ask an admin for a new one." };
  await startSession(userId);
  redirect("/home");
}

export async function claimAdmin(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const code = process.env.ADMIN_SETUP_CODE;
  if (!(await allow(`claim:${user.id}`, 5, 3600)) || !(await allow("claim:all", 30, 3600))) return { error: "Too many attempts. Try again in an hour." };
  if (!code || code.length < 12) return { error: "ADMIN_SETUP_CODE is not set, or has fewer than 12 characters." };
  if (!secretsMatch(String(data.get("code") ?? ""), code)) return { error: "That code is not correct." };
  await (await getDb()).update(users).set({ role: "admin" }).where(eq(users.id, user.id));
  redirect("/admin");
}

export async function deleteAccount(_: FormState, data: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!(await allow(`password:${user.id}`, 10, 900))) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  if (!(await checkPassword(String(data.get("password") ?? ""), user.passwordHash))) return { error: "The password is not correct." };
  await endSession();
  await (await getDb()).delete(users).where(eq(users.id, user.id));
  await forgetPerson(user.id);
  redirect("/");
}
