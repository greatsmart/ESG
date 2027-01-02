import { and, asc, count, desc, eq, gte, ilike, inArray, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { closeReport, judgeMaterial, makeResetLink, manageMember, setHidden } from "@/app/actions/community";
import { ActionForm, Submit } from "@/components/form";
import { PageHead } from "@/components/head";
import { getDb } from "@/db";
import { counters, decks, materials, posts, replies, reports, settings, users } from "@/db/schema";
import { aiReady } from "@/lib/ai";
import { requireStaff } from "@/lib/auth";
import { growth } from "@/lib/growth";
import { ago, addDays, showDate, today } from "@/lib/dates";

export const metadata: Metadata = { title: "Admin" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireStaff();
  const q = String((await searchParams).q ?? "").trim().slice(0, 100);
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const db = await getDb();
  const admin = me.role === "admin";
  const [pending, open, [all], [active], [ai], members, grown, newPosts, newReplies, newDecks, [backup]] = await Promise.all([
    db.select({ m: materials, by: users.name }).from(materials).leftJoin(users, eq(users.id, materials.uploaderId)).where(eq(materials.status, "pending")).orderBy(asc(materials.createdAt)).limit(50),
    db.select({ r: reports, by: users.name }).from(reports).leftJoin(users, eq(users.id, reports.reporterId)).where(eq(reports.resolved, false)).orderBy(asc(reports.createdAt)).limit(50),
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(users).where(gte(users.lastStudyDay, addDays(today(), -6))),
    db.select({ n: counters.count }).from(counters).where(eq(counters.key, `ai:site:${today()}`)),
    admin ? db.select().from(users).where(q ? or(ilike(users.name, like), ilike(users.email, like)) : undefined).orderBy(desc(users.createdAt)).limit(25) : [],
    growth(),
    db.select({ id: posts.id, title: posts.title, body: posts.body, at: posts.createdAt, by: users.name }).from(posts).leftJoin(users, eq(users.id, posts.authorId)).where(and(eq(posts.held, true), eq(posts.hidden, false))).orderBy(asc(posts.createdAt)).limit(50),
    db.select({ id: replies.id, postId: replies.postId, body: replies.body, at: replies.createdAt, by: users.name }).from(replies).leftJoin(users, eq(users.id, replies.authorId)).where(and(eq(replies.held, true), eq(replies.hidden, false))).orderBy(asc(replies.createdAt)).limit(50),
    db.select({ id: decks.id, title: decks.title, at: decks.createdAt, by: users.name }).from(decks).leftJoin(users, eq(users.id, decks.ownerId)).where(and(eq(decks.shared, true), eq(decks.approved, false), eq(decks.hidden, false))).orderBy(asc(decks.createdAt)).limit(50),
    db.select().from(settings).where(eq(settings.key, "last_backup")),
  ]);
  const replyIds = open.filter((o) => o.r.targetType === "reply").map((o) => o.r.targetId);
  const parents = new Map(replyIds.length ? (await db.select({ id: replies.id, postId: replies.postId }).from(replies).where(inArray(replies.id, replyIds))).map((r) => [r.id, r.postId]) : []);
  const target = (r: (typeof open)[number]["r"]) => r.targetType === "material" ? `/library/${r.targetId}` : r.targetType === "deck" ? `/flashcards/${r.targetId}` : `/board/${r.targetType === "reply" ? parents.get(r.targetId) ?? "" : r.targetId}`;
  const firsts = [
    ...newPosts.map((p) => ({ type: "post", id: p.id, what: "Post", title: p.title, text: p.body, href: `/board/${p.id}`, at: p.at, by: p.by })),
    ...newReplies.map((r) => ({ type: "reply", id: r.id, what: "Reply", title: "", text: r.body, href: `/board/${r.postId}`, at: r.at, by: r.by })),
    ...newDecks.map((d) => ({ type: "deck", id: d.id, what: "Shared deck", title: d.title, text: "Open it to read the cards.", href: `/flashcards/${d.id}`, at: d.at, by: d.by })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
  const backupAge = backup ? Math.floor((Date.now() - Date.parse(backup.value)) / 86_400_000) : null;
  const facts = [["Members", all!.n], ["Studied this week", active!.n], ["AI requests today", aiReady() ? ai?.n ?? 0 : "Off"]];
  return (
    <div className="space-y-12">
      <PageHead title="Admin" />
      <dl className="grid grid-cols-3 gap-4 border-y border-line py-5">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="hint">{k}</dt><dd className="font-display text-2xl text-navy">{v}</dd></div>)}</dl>
      <section><h2>First posts to check</h2>
        <p className="hint mt-1">A new member’s first three wait here. After that they post freely.</p>
        <ul className="rows mt-3 border-y border-line">
          {firsts.map((f) => <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0 flex-1 basis-72 [overflow-wrap:anywhere]"><Link className="link" href={f.href}>{f.title || f.what}</Link><p className="mt-1 line-clamp-4 whitespace-pre-line">{f.text}</p><span className="hint block">{f.what} by {f.by ?? "a former member"}, {ago(f.at)}</span></div>
            <form action={setHidden} className="flex gap-2"><input type="hidden" name="id" value={f.id} /><input type="hidden" name="type" value={f.type} /><button className="btn btn-main" name="hidden" value="0">Approve<span className="sr-only"> {f.what.toLowerCase()}</span></button><button className="btn btn-line" name="hidden" value="1">Hide</button></form></li>)}
          {!firsts.length && <li className="py-4">No first posts are waiting.</li>}
        </ul>
      </section>
      <section><h2>Uploads to check</h2>
        <ul className="rows mt-3 border-y border-line">
          {pending.map(({ m, by }) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><Link className="link" href={`/library/${m.id}`}>{m.title}</Link><span className="hint block">{m.subject}, from {by ?? "a former member"}, {ago(m.createdAt)}</span></span>
            <form action={judgeMaterial} className="flex gap-2"><input type="hidden" name="id" value={m.id} /><button className="btn btn-main" name="verdict" value="approved">Approve</button><button className="btn btn-line" name="verdict" value="rejected">Reject</button></form></li>)}
          {!pending.length && <li className="py-4">Nothing is waiting.</li>}
        </ul>
      </section>
      <section><h2>Reports</h2>
        <ul className="rows mt-3 border-y border-line">
          {open.map(({ r, by }) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{r.reason}<span className="hint block">By {by ?? "a former member"}, {ago(r.createdAt)}. <Link className="link" href={target(r)}>Open the {r.targetType}</Link></span></span>
            <form action={closeReport}><input type="hidden" name="id" value={r.id} /><button className="btn btn-line">Mark as dealt with</button></form></li>)}
          {!open.length && <li className="py-4">No open reports.</li>}
        </ul>
      </section>
      <section><h2>Growth</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 border-y border-line py-5 sm:grid-cols-4">{[
          ["Joined in the last 7 days", grown.joined],
          ["Of those, invited by a friend", grown.invited],
          ["Still studying a week after joining", grown.old ? `${Math.round((100 * grown.kept) / grown.old)}%` : "Too early"],
          ["Members with reminders on", grown.reminded],
        ].map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="hint">{k}</dt><dd className="font-display text-2xl text-navy">{v}</dd></div>)}</dl>
        <p className="hint mt-2">The week-after figure covers people who joined 7 to 60 days ago.</p>
      </section>
      {admin && (
        <section><h2>Members</h2>
          <form className="mt-3 flex gap-3" role="search"><input className="field" type="search" name="q" defaultValue={q} placeholder="Name or email" aria-label="Find a member" /><button className="btn btn-main">Find</button></form>
          <ul className="rows mt-4 border-y border-line">{members.map((u) => (
            <li key={u.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="min-w-0 [overflow-wrap:anywhere]"><strong className="text-navy">{u.name}</strong> {u.role !== "member" && <span className="tag">{u.role}</span>} {u.suspended && <span className="tag bg-failbg text-fail">Suspended</span>}<span className="hint block">{u.email}, joined {showDate(u.createdAt)}</span></span>
                {u.id !== me.id && <form action={manageMember} className="flex flex-wrap gap-2"><input type="hidden" name="id" value={u.id} />
                  {u.role !== "admin" && <button className="btn btn-line" name="change" value={u.role === "member" ? "moderator" : "member"}>{u.role === "member" ? "Make moderator" : "Remove moderator"}</button>}
                  <button className="btn btn-line" name="change" value={u.suspended ? "restore" : "suspend"}>{u.suspended ? "Restore" : "Suspend"}</button></form>}
              </div>
              {u.id !== me.id && <ActionForm action={makeResetLink.bind(null, u.id)} className="mt-2 space-y-2 [overflow-wrap:anywhere]"><Submit className="min-h-9! px-0! text-soft font-normal! hover:underline" busy="Making a link">Make a password reset link</Submit></ActionForm>}
            </li>
          ))}</ul>
        </section>
      )}
      {admin && (
        <section className="max-w-xl"><h2>Backup</h2>
          <p className={`mt-2 ${backupAge === null || backupAge > 7 ? "text-fail" : ""}`}>{backupAge === null ? "No backup has been made yet." : backupAge === 0 ? "The last backup was made today." : `The last backup is ${backupAge} ${backupAge === 1 ? "day" : "days"} old.`} Make one every week, and keep it away from this computer too.</p>
          <form action="/api/admin/backup" method="post" className="mt-4 space-y-4">
            <label className="block"><span className="label">Backup words</span><input className="field" type="password" name="words" autoComplete="off" minLength={16} required /><span className="hint">At least 16 characters. They lock the file. Without them nobody can open it, not even you, so keep them somewhere safe.</span></label>
            <label className="block"><span className="label">Your password</span><input className="field" type="password" name="password" autoComplete="current-password" required /></label>
            <button className="btn btn-line">Download a backup</button>
          </form>
        </section>
      )}
    </div>
  );
}
