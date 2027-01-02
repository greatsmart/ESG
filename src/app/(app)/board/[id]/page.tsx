import { and, asc, eq, inArray, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import { addReply, removeOwn, setHidden } from "@/app/actions/community";
import { AiButton } from "@/components/ai-button";
import { ActionForm, Submit } from "@/components/form";
import { Md } from "@/components/md";
import { Report } from "@/components/report";
import { Accept, Vote } from "@/components/vote";
import { getDb } from "@/db";
import { posts, replies, users, votes } from "@/db/schema";
import { aiReady } from "@/lib/ai";
import { isStaff, requireUser } from "@/lib/auth";
import { POST_KINDS } from "@/lib/constants";
import { ago } from "@/lib/dates";
import { isId } from "@/lib/ids";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ai?: string }> }) {
  const user = await requireUser();
  const [{ id }, { ai }] = await Promise.all([params, searchParams]);
  const staff = isStaff(user);
  const db = await getDb();
  const [row] = isId(id) ? await db.select({ post: posts, author: users.name }).from(posts).leftJoin(users, eq(users.id, posts.authorId)).where(eq(posts.id, id)) : [];
  if (!row || ((row.post.hidden || row.post.held) && !staff && row.post.authorId !== user.id)) notFound();
  const { post } = row;
  const list = await db.select({ reply: replies, author: users.name }).from(replies).leftJoin(users, eq(users.id, replies.authorId))
    .where(and(eq(replies.postId, post.id), staff ? undefined : or(eq(replies.authorId, user.id), and(eq(replies.hidden, false), eq(replies.held, false))))).orderBy(asc(replies.createdAt));
  const rank = (r: (typeof list)[number]["reply"]) => (r.id === post.acceptedReplyId ? Infinity : r.votes);
  list.sort((a, b) => rank(b.reply) - rank(a.reply) || a.reply.createdAt.getTime() - b.reply.createdAt.getTime());
  const voted = new Set((await db.select({ id: votes.targetId }).from(votes)
    .where(and(eq(votes.userId, user.id), inArray(votes.targetId, [post.id, ...list.map((r) => r.reply.id)])))).map((v) => v.id));
  const own = post.authorId === user.id;
  const canAskAi = aiReady() && post.kind === "question" && !list.some((r) => r.reply.isAi);

  const tools = (type: "post" | "reply", item: { id: string; authorId: string | null; hidden: boolean; held: boolean }) => (
    <>
      {item.authorId !== user.id && <Report type={type} id={item.id} />}
      {item.authorId === user.id && (
        <details className="text-[0.95rem]"><summary className="inline-flex min-h-9 items-center text-fail hover:underline">Delete</summary>
          <form action={removeOwn} className="mt-2"><input type="hidden" name="id" value={item.id} /><input type="hidden" name="type" value={type} /><button className="btn btn-line text-fail">Delete for everyone</button></form>
        </details>
      )}
      {staff && <form action={setHidden}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="type" value={type} /><input type="hidden" name="hidden" value={item.hidden || item.held ? "0" : "1"} /><button className="min-h-9 text-[0.95rem] text-soft hover:underline">{item.hidden ? "Show again" : item.held ? "Approve" : "Hide"}</button></form>}
    </>
  );

  return (
    <div className="max-w-3xl space-y-8">
      <article>
        <p className="hint">{POST_KINDS[post.kind]} in {post.subject}</p>
        <h1 className="mt-1">{post.title}</h1>
        <p className="hint mt-2">{row.author ?? "Former member"}, {ago(post.createdAt)}</p>
        {(post.hidden || post.held) && <p className="mt-4 rounded-xl bg-foil/60 px-4 py-3 text-deep">{post.hidden ? "Members reported this, or a moderator hid it. Nobody else can see it until a moderator has looked." : own ? "Saved. A moderator checks a new member’s first posts. Until this one is approved, only you and moderators can see it." : "A new member’s post. Only the author and moderators can see it until it is approved."}</p>}
        <div className="panel mt-5"><Md>{post.body}</Md></div>
        <div className="mt-4 flex flex-wrap items-start gap-4">
          {!post.held && !post.hidden && <Vote type="post" id={post.id} count={post.votes} voted={voted.has(post.id)} mine={own} word={post.kind === "suggestion" ? "Support" : "Useful"} />}
          {canAskAi && <AiButton auto={ai === "1" && own} url="/api/ai/answer" body={{ postId: post.id }} label="Ask Navon for an answer" busy="Working on an answer" />}
          {tools("post", post)}
        </div>
      </article>
      <section>
        <h2>{list.length === 0 ? "No replies yet" : `${list.length} ${list.length === 1 ? "reply" : "replies"}`}</h2>
        <ul className="mt-4 space-y-4">
          {list.map(({ reply, author }) => {
            const accepted = reply.id === post.acceptedReplyId;
            return (
              <li key={reply.id} className={`panel ${accepted ? "border-2 border-pass" : ""} ${reply.hidden ? "opacity-60" : ""}`}>
                <p className="mb-2.5 flex flex-wrap items-center gap-2"><strong className="text-navy">{reply.isAi ? "Navon, AI answer" : author ?? "Former member"}</strong><span className="hint">{ago(reply.createdAt)}</span>{accepted && <span className="tag bg-passbg text-pass">Answer</span>}{reply.hidden ? <span className="tag">Hidden until a moderator has looked</span> : reply.held && <span className="tag bg-foil text-deep">Waiting for a moderator</span>}</p>
                <Md>{reply.body}</Md>
                {reply.isAi && <p className="hint mt-3">Written by AI, which can be wrong. Members can correct it below.</p>}
                <div className="mt-4 flex flex-wrap items-start gap-4">
                  {!reply.held && !reply.hidden && <Vote type="reply" id={reply.id} count={reply.votes} voted={voted.has(reply.id)} mine={reply.authorId === user.id} word="Helpful" />}
                  {own && post.kind === "question" && !reply.held && !reply.hidden && <Accept id={reply.id} accepted={accepted} />}
                  {tools("reply", reply)}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      {!post.hidden && (
        <ActionForm action={addReply.bind(null, post.id)} className="space-y-4">
          <label className="block"><span className="label">Your reply</span><textarea className="field" name="body" rows={5} required maxLength={8000} placeholder="Show the steps, so it helps with the next question too" /></label>
          <Submit busy="Posting">Post reply</Submit>
        </ActionForm>
      )}
    </div>
  );
}
