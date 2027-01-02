import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/head";
import { getDb } from "@/db";
import { posts, users } from "@/db/schema";
import { isStaff, requireUser } from "@/lib/auth";
import { POST_KINDS, SUBJECTS, type PostKind } from "@/lib/constants";
import { ago } from "@/lib/dates";

export const metadata: Metadata = { title: "Board" };
const PER_PAGE = 20;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const kind = params.kind && params.kind in POST_KINDS ? (params.kind as PostKind) : null;
  const subject = SUBJECTS.includes(params.subject ?? "") ? params.subject! : "";
  const open = params.open === "1";
  const q = String(params.q ?? "").trim().slice(0, 100);
  const page = Math.min(500, Math.max(1, Math.floor(Number(params.page)) || 1));
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const db = await getDb();
  const rows = await db.select({ post: posts, author: users.name }).from(posts).leftJoin(users, eq(users.id, posts.authorId))
    .where(and(
      eq(posts.hidden, false), isStaff(user) ? undefined : or(eq(posts.held, false), eq(posts.authorId, user.id)), kind ? eq(posts.kind, kind) : undefined, subject ? eq(posts.subject, subject) : undefined,
      open ? and(eq(posts.kind, "question"), sql`${posts.acceptedReplyId} is null`) : undefined,
      q ? or(ilike(posts.title, like), ilike(posts.body, like)) : undefined,
    ))
    // Suggestions rise with support. Everything else is newest first.
    .orderBy(...(kind === "suggestion" ? [desc(posts.votes)] : []), desc(posts.createdAt))
    .limit(PER_PAGE + 1).offset((page - 1) * PER_PAGE);
  const link = (change: Record<string, string>) => {
    const next = new URLSearchParams({ ...(kind && { kind }), ...(subject && { subject }), ...(open && { open: "1" }), ...(q && { q }), ...change });
    for (const [k, v] of [...next]) if (!v) next.delete(k);
    return `/board?${next}`;
  };
  const tabs = [["", "Everything"], ["question", "Questions"], ["discussion", "Discussions"], ["suggestion", "Suggestions"]] as const;

  return (
    <>
      <PageHead title="Board" action={<Link href={`/board/new${kind ? `?kind=${kind}` : ""}`} className="btn btn-gold">{kind === "suggestion" ? "Make a suggestion" : "Ask or post"}</Link>}>
        {kind === "suggestion" ? "Ideas for the group. Support the ones you want, and the most wanted rise to the top." : "Ask what has you stuck, and help where you can."}
      </PageHead>
      <nav aria-label="Post type" className="flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map(([k, name]) => <Link key={k} href={link({ kind: k, open: "" })} aria-current={(kind ?? "") === k ? "page" : undefined} className="min-h-11 whitespace-nowrap border-b-3 border-transparent px-3 py-2 aria-[current=page]:border-gold aria-[current=page]:font-semibold aria-[current=page]:text-navy">{name}</Link>)}
      </nav>
      <form className="mt-5 flex flex-wrap items-center gap-3" role="search">
        {kind && <input type="hidden" name="kind" value={kind} />}
        <input className="field w-auto! flex-1 basis-52" type="search" name="q" defaultValue={q} placeholder="Search posts" aria-label="Search posts" />
        <select className="field w-auto! flex-1 basis-44" name="subject" defaultValue={subject} aria-label="Subject"><option value="">All subjects</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
        {(!kind || kind === "question") && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="open" value="1" defaultChecked={open} className="size-5 accent-navy" />Unanswered only</label>}
        <button className="btn btn-main">Search</button>
      </form>
      <ul className="rows mt-6 border-y border-line">
        {rows.slice(0, PER_PAGE).map(({ post, author }) => (
          <li key={post.id} className="grid grid-cols-[1fr_auto] gap-4 py-4">
            <div className="min-w-0">
              <Link href={`/board/${post.id}`} className="font-display text-xl text-navy hover:underline">{post.title}</Link>
              <p className="hint mt-1">{author ?? "Former member"} in {post.subject}, {ago(post.createdAt)}</p>
              <p className="mt-1.5 flex gap-2">{!kind && <span className="tag bg-white">{POST_KINDS[post.kind]}</span>}{post.held && <span className="tag bg-foil text-deep">Waiting for a check</span>}{post.acceptedReplyId && <span className="tag bg-passbg text-pass">Answered</span>}</p>
            </div>
            <p className="hint text-right">{post.replyCount} {post.replyCount === 1 ? "reply" : "replies"}{post.votes > 0 && <><br />{post.votes} {post.kind === "suggestion" ? "in support" : "found it useful"}</>}</p>
          </li>
        ))}
        {!rows.length && <li className="py-10">Nothing here yet. <Link className="link" href="/board/new">Write the first post</Link></li>}
      </ul>
      <div className="mt-5 flex justify-between">
        {page > 1 ? <Link className="btn btn-line" href={link({ page: String(page - 1) })}>Newer</Link> : <span />}
        {rows.length > PER_PAGE && <Link className="btn btn-line" href={link({ page: String(page + 1) })}>Older</Link>}
      </div>
    </>
  );
}
