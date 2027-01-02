"use server";

import { and, eq, gt, inArray, like, lt, ne, or } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { getDb } from "@/db";
import { counters, files, forgetQueue, materials, posts, replies, resetTokens, sessions, users } from "@/db/schema";
import { ageFrom, emailKey } from "@/lib/age";
import {
  checkPassword, currentUser, endSession, hashPassword, newToken, requireUser, secretsMatch, sha256, startSession,
} from "@/lib/auth";
import { isUniversity, STUDENT_TRACKS, SUBJECTS } from "@/lib/constants";
import { forget, forgetCode } from "@/lib/navon-training";
import { today } from "@/lib/dates";
import { inviterFor } from "@/lib/invites";
import { allow } from "@/lib/limits";
import { mailOn, sendConfirm, sendReset } from "@/lib/mail";
import { passwordProblem } from "@/lib/password";
import { keepVisitorDaily } from "@/lib/study";
import { readPlayed } from "@/lib/visitor";

const address = z.email("Enter a valid email address.").max(200);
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

async function makeToken(userId: string, purpose: "reset" | "confirm", hours: number) {
  const token = newToken();
  const db = await getDb();
  await db.delete(resetTokens).where(or(lt(resetTokens.expiresAt, new Date()), and(eq(resetTokens.userId, userId), eq(resetTokens.purpose, purpose))));
  await db.insert(resetTokens).values({ tokenHash: sha256(token), userId, purpose, expiresAt: new Date(Date.now() + hours * 3_600_000) });
  return token;
}

export async function signUp(_: FormState, data: FormData): Promise<FormState> {
  // Checked first and never written down: a child under 13 leaves nothing behind.
  const age = ageFrom(String(data.get("born") ?? ""), today());
  if (age.is === "wrong") return { error: "Check your date of birth." };
  if (age.is === "child") return { error: "ESG is for people aged 13 and over. We have not kept anything you typed." };
  if (age.is === "teen" && data.get("guardian") !== "on") return { error: "Ask a parent or guardian first, then tick the box." };
  if (data.get("agree") !== "on") return { error: "Read the terms and community rules, then tick the box." };
  const parsed = profile.extend({ email: address }).safeParse({ ...readProfile(data), email: String(data.get("email") ?? "").trim().toLowerCase() });
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  // Many phones share one address on Nigerian networks, so this only stops a flood.
  if (!(await allow(`signup:${await visitor()}`, 60, 3600))) return { error: "Too many new accounts from this connection. Try again in an hour." };
  const values = parsed.data;
  const plain = String(data.get("password") ?? "");
  const problem = await passwordProblem(plain, [values.name, values.email]);
  if (problem) return { error: problem };
  const db = await getDb();
  const inviter = await inviterFor(data.get("invite"));
  const now = new Date();
  const [user] = await db.insert(users).values({
    ...values, emailKey: emailKey(values.email), invitedBy: inviter?.id, passwordHash: await hashPassword(plain), termsAgreedAt: now,
    ...(age.is === "teen" && { adultFrom: age.adultFrom, guardianAgreedAt: now }),
  }).onConflictDoNothing().returning({ id: users.id });
  if (!user) return { error: "This email already has an account. Sign in instead." };
  await startSession(user.id);
  if (mailOn()) {
    const token = await makeToken(user.id, "confirm", 48);
    after(() => sendConfirm(values.email, token));
  }
  const played = readPlayed(data.get("played"), today());
  // The account exists by now, so a problem here must not look like a failed sign-up.
  if (played) await keepVisitorDaily(db, user.id, played.level, played.answers).catch((error) => console.error("Daily five not kept", error));
  redirect("/home");
}

export async function signIn(_: FormState, data: FormData): Promise<FormState> {
  const email = emailKey(String(data.get("email") ?? "").slice(0, 200));
  const plain = String(data.get("password") ?? "").slice(0, 200);
  const within = (await allow(`login:${email}`, 10, 900)) && (await allow(`login-ip:${await visitor()}`, 60, 900));
  if (!within) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.emailKey, email));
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
  const next = String(data.get("next") ?? "");
  const problem = await passwordProblem(next, [user.name, user.email]);
  if (problem) return { error: problem };
  if (!(await checkPassword(String(data.get("current") ?? ""), user.passwordHash))) return { error: "Your current password is not correct." };
  const db = await getDb();
  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await db.delete(resetTokens).where(eq(resetTokens.userId, user.id));
  await startSession(user.id);
  return { ok: "Password changed. Your other devices are signed out." };
}

/** The same answer whether or not the address has an account. */
export async function askReset(_: FormState, data: FormData): Promise<FormState> {
  if (!mailOn()) return { error: "The site cannot send email yet. Message an admin in the WhatsApp group instead." };
  const parsed = address.safeParse(String(data.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const key = emailKey(parsed.data);
  const answer = { ok: "If that address has an account, a link is on its way. Look in your spam folder too." };
  if (!(await allow(`reset-ip:${await visitor()}`, 30, 3600))) return { error: "Too many requests from this connection. Try again in an hour." };
  if (!(await allow(`reset:${key}`, 3, 3600))) return answer;
  after(async () => {
    const [user] = await (await getDb()).select().from(users).where(eq(users.emailKey, key));
    if (user && !user.suspended) await sendReset(user.email, await makeToken(user.id, "reset", 1));
  });
  return answer;
}

export async function resetPassword(token: string, _: FormState, data: FormData): Promise<FormState> {
  const next = String(data.get("next") ?? "");
  if (!(await allow(`reset-try:${await visitor()}`, 60, 3600))) return { error: "Too many attempts. Try again in an hour." };
  const problem = await passwordProblem(next);
  if (problem) return { error: problem };
  const passwordHash = await hashPassword(next);
  const db = await getDb();
  const userId = await db.transaction(async (tx) => {
    const [used] = await tx.delete(resetTokens)
      .where(and(eq(resetTokens.tokenHash, sha256(token)), eq(resetTokens.purpose, "reset"), gt(resetTokens.expiresAt, new Date()))).returning();
    if (!used) return null;
    await tx.update(users).set({ passwordHash }).where(eq(users.id, used.userId));
    await tx.delete(sessions).where(eq(sessions.userId, used.userId));
    return used.userId;
  });
  if (!userId) return { error: `This link has expired or was already used. ${mailOn() ? "Ask for a new one on the sign-in page." : "Ask an admin for a new one."}` };
  await startSession(userId);
  redirect("/home");
}

export async function confirmEmail(token: string, _: FormState, _data: FormData): Promise<FormState> {
  const db = await getDb();
  const [used] = await db.delete(resetTokens)
    .where(and(eq(resetTokens.tokenHash, sha256(token)), eq(resetTokens.purpose, "confirm"), gt(resetTokens.expiresAt, new Date()))).returning();
  if (!used) return { error: "This link has expired or was already used. Send a new one from your profile." };
  await db.update(users).set({ emailConfirmedAt: new Date() }).where(eq(users.id, used.userId));
  redirect("/home");
}

export async function sendConfirmAgain(_: FormState, _data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.emailConfirmedAt || !mailOn()) return { error: "There is nothing to confirm." };
  if (!(await allow(`confirm:${user.id}`, 3, 3600))) return { error: "We have sent three links in the last hour. Look in your spam folder, or try again later." };
  return (await sendConfirm(user.email, await makeToken(user.id, "confirm", 48)))
    ? { ok: `Sent to ${user.email}.` } : { error: "The email could not be sent. Try again in a few minutes." };
}

export async function changeEmail(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await allow(`password:${user.id}`, 10, 900))) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  const parsed = address.safeParse(String(data.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  if (!(await checkPassword(String(data.get("password") ?? ""), user.passwordHash))) return { error: "The password is not correct." };
  if (parsed.data === user.email) return { error: "That is already your email." };
  const db = await getDb();
  const key = emailKey(parsed.data);
  const [taken] = await db.select({ id: users.id }).from(users).where(and(eq(users.emailKey, key), ne(users.id, user.id)));
  if (taken) return { error: "Another account uses this email." };
  const saved = await db.update(users).set({ email: parsed.data, emailKey: key, emailConfirmedAt: null }).where(eq(users.id, user.id)).then(() => true, () => false);
  if (!saved) return { error: "Another account uses this email." };
  // Links sent to the old address must stop working.
  await db.delete(resetTokens).where(eq(resetTokens.userId, user.id));
  if (mailOn()) {
    const token = await makeToken(user.id, "confirm", 48);
    after(() => sendConfirm(parsed.data, token));
  }
  revalidatePath("/profile");
  return { ok: mailOn() ? "Email changed. Open the link we sent there." : "Email changed. Use it the next time you sign in." };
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
  const everything = data.get("everything") === "on";
  const person = forgetCode(user.id);
  const db = await getDb();
  await endSession();
  await db.transaction(async (tx) => {
    // Library files that others already use stay, without a name, unless the member wants them gone as well.
    const keep = everything ? [] : (await tx.select({ id: materials.fileId }).from(materials)
      .where(and(eq(materials.uploaderId, user.id), eq(materials.status, "approved")))).flatMap((m) => m.id ?? []);
    await tx.delete(materials).where(and(eq(materials.uploaderId, user.id), everything ? undefined : ne(materials.status, "approved")));
    const mine = (await tx.select({ id: files.id }).from(files).where(eq(files.ownerId, user.id))).map((f) => f.id).filter((id) => !keep.includes(id));
    if (mine.length) await tx.delete(files).where(inArray(files.id, mine));
    if (everything) {
      await tx.delete(posts).where(eq(posts.authorId, user.id));
      const gone = await tx.delete(replies).where(eq(replies.authorId, user.id)).returning({ id: replies.id, postId: replies.postId });
      if (gone.length) await tx.update(posts).set({ acceptedReplyId: null }).where(inArray(posts.acceptedReplyId, gone.map((g) => g.id)));
      for (const postId of new Set(gone.map((g) => g.postId))) {
        await tx.update(posts).set({ replyCount: await tx.$count(replies, and(eq(replies.postId, postId), eq(replies.hidden, false), eq(replies.held, false))) }).where(eq(posts.id, postId));
      }
    } else {
      // Nobody has checked these, so they do not stay behind without an owner.
      await tx.delete(posts).where(and(eq(posts.authorId, user.id), or(eq(posts.held, true), eq(posts.hidden, true))));
      await tx.delete(replies).where(and(eq(replies.authorId, user.id), or(eq(replies.held, true), eq(replies.hidden, true))));
    }
    // Counters carry the account's id or address in their key.
    await tx.delete(counters).where(or(like(counters.key, `%${user.id}%`), eq(counters.key, `login:${emailKey(user.email)}`), eq(counters.key, `reset:${emailKey(user.email)}`)));
    if (person) await tx.insert(forgetQueue).values({ person }).onConflictDoNothing();
    await tx.delete(users).where(eq(users.id, user.id));
  });
  // If the training store does not answer now, the evening job tries again until it does.
  if (person && (await forget(person))) await db.delete(forgetQueue).where(eq(forgetQueue.person, person));
  redirect("/");
}
