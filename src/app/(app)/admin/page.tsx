import { asc, count, desc, eq, gte, ilike, inArray, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { closeReport, judgeMaterial, makeResetLink, manageMember } from "@/app/actions/community";
import { ActionForm, Submit } from "@/components/form";
import { PageHead } from "@/components/head";
import { getDb } from "@/db";
import { counters, materials, replies, reports, users } from "@/db/schema";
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
  const [pending, open, [all], [active], [ai], members, grown] = await Promise.all([
    db.select({ m: materials, by: users.name }).from(materials).leftJoin(users, eq(users.id, materials.uploaderId)).where(eq(materials.status, "pending")).orderBy(asc(materials.createdAt)).limit(50),
    db.select({ r: reports, by: users.name }).from(reports).leftJoin(users, eq(users.id, reports.reporterId)).where(eq(reports.resolved, false)).orderBy(asc(reports.createdAt)).limit(50),
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(users).where(gte(users.lastStudyDay, addDays(today(), -6))),
    db.select({ n: counters.count }).from(counters).where(eq(counters.key, `ai:site:${today()}`)),
    admin ? db.select().from(users).where(q ? or(ilike(users.name, like), ilike(users.email, like)) : undefined).orderBy(desc(users.createdAt)).limit(25) : [],
    growth(),
  ]);
  const replyIds = open.filter((o) => o.r.targetType === "reply").map((o) => o.r.targetId);
  const parents = new Map(replyIds.length ? (await db.select({ id: replies.id, postId: replies.postId }).from(replies).where(inArray(replies.id, replyIds))).map((r) => [r.id, r.postId]) : []);
  const target = (r: (typeof open)[number]["r"]) => r.targetType === "material" ? `/library/${r.targetId}` : `/board/${r.targetType === "reply" ? parents.get(r.targetId) ?? "" : r.targetId}`;
  const facts = [["Members", all!.n], ["Studied this week", active!.n], ["AI requests today", aiReady() ? ai?.n ?? 0 : "Off"]];
  return (
    <div className="space-y-12">
      <PageHead title="Admin" />
      <dl className="grid grid-cols-3 gap-4 border-y border-line py-5">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="hint">{k}</dt><dd className="font-display text-2xl text-navy">{v}</dd></div>)}</dl>
      <section><h2>Growth</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 border-y border-line py-5 sm:grid-cols-4">{[
          ["Joined in the last 7 days", grown.joined],
          ["Of those, invited by a friend", grown.invited],
          ["Still studying a week after joining", grown.old ? `${Math.round((100 * grown.kept) / grown.old)}%` : "Too early"],
          ["Members with reminders on", grown.reminded],
        ].map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="hint">{k}</dt><dd className="font-display text-2xl text-navy">{v}</dd></div>)}</dl>
        <p className="hint mt-2">The week-after figure covers people who joined 7 to 60 days ago.</p>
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
    </div>
  );
}
