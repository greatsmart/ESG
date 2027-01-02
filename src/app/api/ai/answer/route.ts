import { and, eq, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { posts, replies } from "@/db/schema";
import { answerPost } from "@/lib/ai";
import { isStaff } from "@/lib/auth";
import { fail, signedPost } from "@/lib/http";
import { isId } from "@/lib/ids";

export const maxDuration = 300;

export const POST = signedPost(async (user, body) => {
  const postId = body.postId;
  if (!isId(postId)) return fail("This post is not available.", 404);
  const db = await getDb();
  const [post] = await db.select().from(posts).where(and(eq(posts.id, postId), eq(posts.hidden, false), isStaff(user) ? undefined : or(eq(posts.held, false), eq(posts.authorId, user.id))));
  if (!post) return fail("This post is not available.", 404);
  const one = and(eq(replies.postId, postId), eq(replies.isAi, true));
  if ((await db.select({ id: replies.id }).from(replies).where(one)).length) return Response.json({ ok: true });
  const answer = await answerPost(user, post);
  await db.transaction(async (tx) => {
    const added = await tx.insert(replies).values({ postId, isAi: true, body: answer }).onConflictDoNothing().returning();
    if (added.length) await tx.update(posts).set({ replyCount: sql`${posts.replyCount} + 1` }).where(eq(posts.id, postId));
  });
  return Response.json({ ok: true });
});
