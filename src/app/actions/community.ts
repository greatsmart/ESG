"use server";

import { and, eq, gt, inArray, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { getDb } from "@/db";
import {
  files, materials, posts, replies, reports, resetTokens, sessions, twoStep, users, votes,
} from "@/db/schema";
import { type Me, isStaff, newToken, requireStaff, requireUser, sha256 } from "@/lib/auth";
import { MATERIAL_KINDS, POST_KINDS, SUBJECTS, TRACKS, type PostKind } from "@/lib/constants";
import { isId } from "@/lib/ids";
import { allow } from "@/lib/limits";
import { notify } from "@/lib/push";
import { award, giveBadge, lockMember, markStudied } from "@/lib/study";
import { CONFIRM_FIRST, hideIfReported, mustWait, needsConfirm, setShown, tellStaff, type Target } from "@/lib/trust";

const subject = z.enum(SUBJECTS as [string, ...string[]], "Choose a subject.");
const WAITING = "Saved. A moderator checks a new member’s first posts, so this one shows to everybody once it is approved.";
/** The same words sent again within two minutes are a double tap, not a second message. */
const justNow = () => new Date(Date.now() - 120_000);
const field = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

export async function addPost(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (needsConfirm(user)) return { error: CONFIRM_FIRST };
  const parsed = z.object({
    kind: z.enum(Object.keys(POST_KINDS) as [PostKind, ...PostKind[]]),
    subject,
    title: z.string().min(8, "Write a title of at least 8 characters.").max(140, "Keep the title under 140 characters."),
    body: z.string().min(10, "Add a little more detail.").max(8000, "Keep the post under 8,000 characters."),
  }).safeParse({ kind: field(data, "kind"), subject: field(data, "subject"), title: field(data, "title"), body: field(data, "body") });
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  if (!(await allow(`post:${user.id}`, 10, 3600))) return { error: "You have posted a lot in the last hour. Try again later." };
  const db = await getDb();
  const held = await mustWait(db, user);
  const post = await db.transaction(async (tx) => {
    await lockMember(tx, user.id);
    const { title, body } = parsed.data;
    const [same] = await tx.select({ id: posts.id }).from(posts)
      .where(and(eq(posts.authorId, user.id), eq(posts.title, title), eq(posts.body, body), gt(posts.createdAt, justNow()))).limit(1);
    if (same) return same;
    const [added] = await tx.insert(posts).values({ ...parsed.data, authorId: user.id, held }).returning({ id: posts.id });
    return added;
  });
  if (held) after(tellStaff);
  redirect(`/board/${post!.id}${data.get("askAi") === "on" && parsed.data.kind === "question" ? "?ai=1" : ""}`);
}

/** A post that still waits for a moderator is open only to its author and staff. */
const openTo = (user: Me) => (isStaff(user) ? undefined : or(eq(posts.held, false), eq(posts.authorId, user.id)));

async function tellAuthor(post: { id: string; title: string; authorId: string | null }, by: string, name: string) {
  if (!post.authorId || post.authorId === by) return;
  await notify(post.authorId, { title: `${name.split(" ")[0]} replied to you`, body: post.title, url: `/board/${post.id}`, tag: `post-${post.id}` });
}

export async function addReply(postId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const body = field(data, "body");
  if (!isId(postId)) return { error: "This post is not available." };
  if (needsConfirm(user)) return { error: CONFIRM_FIRST };
  if (body.length < 2) return { error: "Write a reply first." };
  if (body.length > 8000) return { error: "Keep the reply under 8,000 characters." };
  if (!(await allow(`reply:${user.id}`, 40, 3600))) return { error: "You have replied a lot in the last hour. Try again later." };
  const db = await getDb();
  const held = await mustWait(db, user);
  const added = await db.transaction(async (tx) => {
    const [post] = await tx.select().from(posts).where(and(eq(posts.id, postId), eq(posts.hidden, false), openTo(user)));
    if (!post) return null;
    await lockMember(tx, user.id);
    const [same] = await tx.select({ id: replies.id }).from(replies)
      .where(and(eq(replies.postId, postId), eq(replies.authorId, user.id), eq(replies.body, body), gt(replies.createdAt, justNow()))).limit(1);
    if (same) return { ...post, repeat: true };
    await tx.insert(replies).values({ postId, authorId: user.id, body, held });
    if (!held) await tx.update(posts).set({ replyCount: sql`${posts.replyCount} + 1` }).where(eq(posts.id, postId));
    // Helping someone else counts as study. Talking to yourself does not.
    if (post.authorId !== user.id) {
      await award(tx, user.id, `reply:${postId}`, 5);
      await markStudied(tx, user.id);
    }
    return { ...post, repeat: false };
  });
  if (!added) return { error: "This post is not available." };
  revalidatePath(`/board/${postId}`);
  if (held) {
    if (!added.repeat) after(tellStaff);
    return { ok: WAITING };
  }
  if (!added.repeat) after(() => tellAuthor(added, user.id, user.name));
  return { ok: "Reply posted." };
}

export async function vote(type: "post" | "reply", id: string) {
  const user = await requireUser();
  if (!isId(id)) return;
  const table = type === "post" ? posts : replies;
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [target] = await tx.select({ authorId: table.authorId }).from(table)
      .where(and(eq(table.id, id), eq(table.hidden, false), eq(table.held, false))).for("update");
    if (!target || target.authorId === user.id) return;
    const removed = await tx.delete(votes).where(and(eq(votes.userId, user.id), eq(votes.targetId, id))).returning();
    if (!removed.length) await tx.insert(votes).values({ userId: user.id, targetId: id });
    await tx.update(table).set({ votes: sql`${table.votes} + ${removed.length ? -1 : 1}` }).where(eq(table.id, id));
  });
  revalidatePath("/board", "layout");
}

export async function acceptReply(replyId: string) {
  const user = await requireUser();
  if (!isId(replyId)) return;
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ reply: replies, post: posts }).from(replies)
      .innerJoin(posts, eq(posts.id, replies.postId)).where(eq(replies.id, replyId));
    if (!row || row.post.authorId !== user.id || row.reply.hidden || row.reply.held) return;
    const next = row.post.acceptedReplyId === replyId ? null : replyId;
    await tx.update(posts).set({ acceptedReplyId: next }).where(eq(posts.id, row.post.id));
    if (next && row.reply.authorId && row.reply.authorId !== user.id) {
      await award(tx, row.reply.authorId, `accepted:${row.post.id}`, 25);
      await giveBadge(tx, row.reply.authorId, "helper");
    }
  });
  revalidatePath("/board", "layout");
}

export async function removeOwn(data: FormData) {
  const user = await requireUser();
  const id = data.get("id");
  if (!isId(id)) return;
  const db = await getDb();
  if (data.get("type") === "post") {
    await db.delete(posts).where(and(eq(posts.id, id), eq(posts.authorId, user.id)));
    redirect("/board");
  }
  await db.transaction(async (tx) => {
    const [gone] = await tx.delete(replies).where(and(eq(replies.id, id), eq(replies.authorId, user.id))).returning();
    if (!gone) return;
    await tx.update(posts).set({
      ...(gone.hidden || gone.held ? {} : { replyCount: sql`${posts.replyCount} - 1` }),
      acceptedReplyId: sql`nullif(${posts.acceptedReplyId}, ${id})`,
    }).where(eq(posts.id, gone.postId));
  });
  revalidatePath("/board", "layout");
}

export async function report(targetType: Target, targetId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const reason = field(data, "reason").slice(0, 500);
  if (!isId(targetId) || !["post", "reply", "material", "deck"].includes(targetType)) return { error: "This item is not available." };
  if (reason.length < 4) return { error: "Say briefly what is wrong." };
  if (!(await allow(`report:${user.id}`, 20, 86_400))) return { error: "You have sent many reports today. Try again tomorrow." };
  const db = await getDb();
  const [added] = await db.insert(reports).values({ reporterId: user.id, targetType, targetId, reason }).onConflictDoNothing().returning({ id: reports.id });
  if (added) {
    await db.transaction((tx) => hideIfReported(tx, targetType, targetId));
    after(tellStaff);
  }
  return { ok: "Reported. A moderator will look at it." };
}

export async function addMaterial(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (needsConfirm(user)) return { error: CONFIRM_FIRST };
  const parsed = z.object({
    title: z.string().min(5, "Write a title of at least 5 characters.").max(140, "Keep the title under 140 characters."),
    kind: z.enum(Object.keys(MATERIAL_KINDS) as [string, ...string[]]),
    subject,
    track: z.enum(Object.keys(TRACKS) as [string, ...string[]]),
    year: z.union([z.literal("").transform(() => null), z.coerce.number().int().min(1950, "Check the year.").max(2100, "Check the year.")]),
    description: z.string().max(1000, "Keep the description under 1,000 characters."),
    linkUrl: z.union([z.literal("").transform(() => null), z.url({ protocol: /^https$/, error: "The link must start with https://" }).max(1000)]),
    fileId: z.union([z.literal("").transform(() => null), z.uuid()]),
  }).safeParse(Object.fromEntries(["title", "kind", "subject", "track", "year", "description", "linkUrl", "fileId"].map((k) => [k, field(data, k)])));
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const values = parsed.data;
  if (!values.fileId && !values.linkUrl) return { error: "Add a file or a link." };
  if (!(await allow(`material:${user.id}`, 20, 86_400))) return { error: "You have added 20 materials today. Continue tomorrow." };
  const db = await getDb();
  if (values.fileId) {
    const [file] = await db.select({ id: files.id }).from(files)
      .where(and(eq(files.id, values.fileId), eq(files.ownerId, user.id), eq(files.complete, true)));
    if (!file) return { error: "The file did not finish uploading. Choose it again." };
  }
  const status = isStaff(user) ? "approved" as const : "pending" as const;
  const [row] = await db.insert(materials).values({ ...values, uploaderId: user.id, status }).returning({ id: materials.id });
  redirect(`/library/${row!.id}`);
}

export async function removeMaterial(data: FormData) {
  const user = await requireUser();
  const id = data.get("id");
  if (!isId(id)) return;
  const db = await getDb();
  const mine = isStaff(user) ? eq(materials.id, id) : and(eq(materials.id, id), eq(materials.uploaderId, user.id));
  const [gone] = await db.delete(materials).where(mine).returning({ fileId: materials.fileId });
  if (gone?.fileId) await db.delete(files).where(eq(files.id, gone.fileId));
  redirect("/library");
}

export async function judgeMaterial(data: FormData) {
  await requireStaff();
  const id = data.get("id");
  const verdict = data.get("verdict");
  if (!isId(id) || (verdict !== "approved" && verdict !== "rejected")) return;
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [row] = await tx.update(materials).set({ status: verdict }).where(eq(materials.id, id)).returning();
    if (verdict === "approved") await tx.update(reports).set({ resolved: true }).where(eq(reports.targetId, id));
    if (verdict !== "approved" || !row?.uploaderId) return;
    await award(tx, row.uploaderId, `material:${id}`, 30);
    await giveBadge(tx, row.uploaderId, "contributor");
  });
  revalidatePath("/admin");
}

/** A moderator shows or hides something. Showing also approves what was waiting. */
export async function setHidden(data: FormData) {
  await requireStaff();
  const id = data.get("id");
  const type = data.get("type");
  const shown = data.get("hidden") !== "1";
  if (!isId(id) || (type !== "post" && type !== "reply" && type !== "deck")) return;
  const db = await getDb();
  const freed = await db.transaction(async (tx) => {
    const [waiting] = type === "reply" && shown
      ? await tx.select({ by: replies.authorId, name: users.name, post: posts }).from(replies).innerJoin(posts, eq(posts.id, replies.postId))
        .leftJoin(users, eq(users.id, replies.authorId)).where(and(eq(replies.id, id), eq(replies.held, true)))
      : [];
    await setShown(tx, type, id, shown);
    return waiting;
  });
  if (freed?.by) after(() => tellAuthor(freed.post, freed.by!, freed.name ?? "Someone"));
  revalidatePath("/", "layout");
}

export async function closeReport(data: FormData) {
  await requireStaff();
  const id = data.get("id");
  if (isId(id)) await (await getDb()).update(reports).set({ resolved: true }).where(eq(reports.id, id));
  revalidatePath("/admin");
}

export async function manageMember(data: FormData) {
  const admin = await requireStaff();
  const id = data.get("id");
  const change = data.get("change");
  if (admin.role !== "admin" || !isId(id) || id === admin.id) return;
  const db = await getDb();
  if (change === "suspend" || change === "restore") {
    await db.update(users).set({ suspended: change === "suspend" }).where(eq(users.id, id));
    if (change === "suspend") await db.delete(sessions).where(eq(sessions.userId, id));
  } else if (change === "moderator" || change === "member") {
    await db.update(users).set({ role: change }).where(and(eq(users.id, id), inArray(users.role, ["member", "moderator"])));
    // A new start for their code app too, which is also how a moderator who lost their phone gets back in.
    await db.delete(twoStep).where(eq(twoStep.userId, id));
    await db.update(sessions).set({ twoStepAt: null }).where(eq(sessions.userId, id));
  }
  revalidatePath("/admin");
}

export async function makeResetLink(userId: string, _: FormState, _data: FormData): Promise<FormState> {
  const admin = await requireStaff();
  if (admin.role !== "admin" || !isId(userId)) return { error: "Only an admin can do this." };
  const token = newToken();
  const db = await getDb();
  await db.delete(resetTokens).where(and(eq(resetTokens.userId, userId), eq(resetTokens.purpose, "reset")));
  await db.insert(resetTokens).values({ tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + 86_400_000) });
  return { ok: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/reset/${token}` };
}
