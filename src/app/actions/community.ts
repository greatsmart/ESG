"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { getDb } from "@/db";
import {
  files, materials, posts, replies, reports, resetTokens, sessions, users, votes,
} from "@/db/schema";
import { isStaff, newToken, requireStaff, requireUser, sha256 } from "@/lib/auth";
import { MATERIAL_KINDS, POST_KINDS, SUBJECTS, TRACKS, type PostKind } from "@/lib/constants";
import { isId } from "@/lib/ids";
import { allow } from "@/lib/limits";
import { notify } from "@/lib/push";
import { award, giveBadge, markStudied } from "@/lib/study";

const subject = z.enum(SUBJECTS as [string, ...string[]], "Choose a subject.");
const field = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

export async function addPost(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z.object({
    kind: z.enum(Object.keys(POST_KINDS) as [PostKind, ...PostKind[]]),
    subject,
    title: z.string().min(8, "Write a title of at least 8 characters.").max(140, "Keep the title under 140 characters."),
    body: z.string().min(10, "Add a little more detail.").max(8000, "Keep the post under 8,000 characters."),
  }).safeParse({ kind: field(data, "kind"), subject: field(data, "subject"), title: field(data, "title"), body: field(data, "body") });
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  if (!(await allow(`post:${user.id}`, 10, 3600))) return { error: "You have posted a lot in the last hour. Try again later." };
  const db = await getDb();
  const [post] = await db.insert(posts).values({ ...parsed.data, authorId: user.id }).returning({ id: posts.id });
  redirect(`/board/${post!.id}${data.get("askAi") === "on" && parsed.data.kind === "question" ? "?ai=1" : ""}`);
}

export async function addReply(postId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const body = field(data, "body");
  if (!isId(postId)) return { error: "This post is not available." };
  if (body.length < 2) return { error: "Write a reply first." };
  if (body.length > 8000) return { error: "Keep the reply under 8,000 characters." };
  if (!(await allow(`reply:${user.id}`, 40, 3600))) return { error: "You have replied a lot in the last hour. Try again later." };
  const db = await getDb();
  const added = await db.transaction(async (tx) => {
    const [post] = await tx.select().from(posts).where(and(eq(posts.id, postId), eq(posts.hidden, false)));
    if (!post) return null;
    await tx.insert(replies).values({ postId, authorId: user.id, body });
    await tx.update(posts).set({ replyCount: sql`${posts.replyCount} + 1` }).where(eq(posts.id, postId));
    // Helping someone else counts as study. Talking to yourself does not.
    if (post.authorId !== user.id) {
      await award(tx, user.id, `reply:${postId}`, 5);
      await markStudied(tx, user.id);
    }
    return post;
  });
  if (!added) return { error: "This post is not available." };
  revalidatePath(`/board/${postId}`);
  if (added.authorId && added.authorId !== user.id) {
    const to = added.authorId;
    after(() => notify(to, { title: `${user.name.split(" ")[0]} replied to you`, body: added.title, url: `/board/${postId}`, tag: `post-${postId}` }));
  }
  return { ok: "Reply posted." };
}

export async function vote(type: "post" | "reply", id: string) {
  const user = await requireUser();
  if (!isId(id)) return;
  const table = type === "post" ? posts : replies;
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [target] = await tx.select({ authorId: table.authorId }).from(table)
      .where(and(eq(table.id, id), eq(table.hidden, false))).for("update");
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
    if (!row || row.post.authorId !== user.id || row.reply.hidden) return;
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
      ...(gone.hidden ? {} : { replyCount: sql`${posts.replyCount} - 1` }),
      acceptedReplyId: sql`nullif(${posts.acceptedReplyId}, ${id})`,
    }).where(eq(posts.id, gone.postId));
  });
  revalidatePath("/board", "layout");
}

export async function report(targetType: "post" | "reply" | "material", targetId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const reason = field(data, "reason").slice(0, 500);
  if (!isId(targetId) || !["post", "reply", "material"].includes(targetType)) return { error: "This item is not available." };
  if (reason.length < 4) return { error: "Say briefly what is wrong." };
  if (!(await allow(`report:${user.id}`, 20, 86_400))) return { error: "You have sent many reports today. Try again tomorrow." };
  await (await getDb()).insert(reports).values({ reporterId: user.id, targetType, targetId, reason });
  return { ok: "Reported. A moderator will look at it." };
}

export async function addMaterial(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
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
    if (verdict !== "approved" || !row?.uploaderId) return;
    await award(tx, row.uploaderId, `material:${id}`, 30);
    await giveBadge(tx, row.uploaderId, "contributor");
  });
  revalidatePath("/admin");
}

export async function setHidden(data: FormData) {
  await requireStaff();
  const id = data.get("id");
  const hidden = data.get("hidden") === "1";
  if (!isId(id)) return;
  const db = await getDb();
  if (data.get("type") === "post") {
    await db.update(posts).set({ hidden }).where(eq(posts.id, id));
  } else {
    await db.transaction(async (tx) => {
      const [row] = await tx.update(replies).set({ hidden })
        .where(and(eq(replies.id, id), eq(replies.hidden, !hidden))).returning();
      if (row) await tx.update(posts).set({ replyCount: sql`${posts.replyCount} + ${hidden ? -1 : 1}` }).where(eq(posts.id, row.postId));
    });
  }
  revalidatePath("/admin");
  revalidatePath("/board", "layout");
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
  }
  revalidatePath("/admin");
}

export async function makeResetLink(userId: string, _: FormState, _data: FormData): Promise<FormState> {
  const admin = await requireStaff();
  if (admin.role !== "admin" || !isId(userId)) return { error: "Only an admin can do this." };
  const token = newToken();
  const db = await getDb();
  await db.delete(resetTokens).where(eq(resetTokens.userId, userId));
  await db.insert(resetTokens).values({ tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + 86_400_000) });
  return { ok: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/reset/${token}` };
}
