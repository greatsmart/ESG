import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/head";
import { getDb } from "@/db";
import { materials } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { MATERIAL_KINDS, SUBJECTS, TRACKS, type MaterialKind, type Track } from "@/lib/constants";
import { showDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Library" };
const PER_PAGE = 20;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = String(params.q ?? "").trim().slice(0, 100);
  const kind = params.kind && params.kind in MATERIAL_KINDS ? params.kind : "";
  const subject = SUBJECTS.includes(params.subject ?? "") ? params.subject! : "";
  const track = params.track && params.track in TRACKS && params.track !== "all" ? params.track : "";
  const page = Math.min(500, Math.max(1, Math.floor(Number(params.page)) || 1));
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const db = await getDb();
  const [rows, mine] = await Promise.all([
    db.select().from(materials).where(and(
      eq(materials.status, "approved"),
      kind ? eq(materials.kind, kind) : undefined,
      subject ? eq(materials.subject, subject) : undefined,
      track ? or(eq(materials.track, track), eq(materials.track, "all")) : undefined,
      q ? or(ilike(materials.title, like), ilike(materials.description, like), ilike(materials.subject, like), sql`${materials.year}::text = ${q}`) : undefined,
    )).orderBy(desc(inArray(materials.track, [user.track, "all"])), desc(materials.createdAt)).limit(PER_PAGE + 1).offset((page - 1) * PER_PAGE),
    db.select().from(materials).where(and(eq(materials.uploaderId, user.id), sql`${materials.status} <> 'approved'`)).orderBy(desc(materials.createdAt)),
  ]);
  const filtered = Boolean(q || kind || subject || track);
  const pageLink = (n: number) => `/library?${new URLSearchParams({ q, kind, subject, track, page: String(n) })}`;

  return (
    <>
      <PageHead title="Library" action={<Link href="/library/add" className="btn btn-gold">Add a material</Link>}>Past questions, notes and books shared by members.</PageHead>
      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]" role="search">
        <input className="field sm:col-span-2 lg:col-span-1" type="search" name="q" defaultValue={q} placeholder="Search by title or year" aria-label="Search the library" />
        <select className="field" name="kind" defaultValue={kind} aria-label="Type"><option value="">All types</option>{Object.entries(MATERIAL_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="field" name="subject" defaultValue={subject} aria-label="Subject"><option value="">All subjects</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="field" name="track" defaultValue={track} aria-label="Exam"><option value="">All exams</option>{Object.entries(TRACKS).filter(([k]) => k !== "all").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn btn-main">Search</button>
      </form>
      {mine.length > 0 && (
        <section className="mt-8"><h2>Your uploads in review</h2>
          <ul className="rows mt-2 border-y border-line">{mine.map((m) => (
            <li key={m.id} className="flex justify-between gap-4 py-3"><Link className="link" href={`/library/${m.id}`}>{m.title}</Link><span className="hint">{m.status === "pending" ? "Waiting for a moderator" : "Not accepted"}</span></li>
          ))}</ul>
        </section>
      )}
      <ul className="rows mt-8 border-y border-line">
        {rows.slice(0, PER_PAGE).map((m) => (
          <li key={m.id} className="py-4">
            <Link href={`/library/${m.id}`} className="font-display text-xl text-navy hover:underline">{m.title}</Link>
            <p className="mt-1.5 flex flex-wrap gap-2">
              <span className="tag">{MATERIAL_KINDS[m.kind as MaterialKind]}</span><span className="tag">{m.subject}</span>
              <span className="tag">{TRACKS[m.track as Track]}</span>{m.year && <span className="tag">{m.year}</span>}
              <span className="hint self-center">Added {showDate(m.createdAt)}</span>
            </p>
          </li>
        ))}
        {!rows.length && (
          <li className="py-10">
            {filtered ? <p>Nothing matches this search. Try fewer filters, or <Link className="link" href="/board/new">ask for it on the board</Link>.</p>
              : <p>The library is ready for its first material. <Link className="link" href="/library/add">Add a past question or a set of notes</Link></p>}
          </li>
        )}
      </ul>
      <div className="mt-5 flex justify-between">
        {page > 1 ? <Link className="btn btn-line" href={pageLink(page - 1)}>Newer</Link> : <span />}
        {rows.length > PER_PAGE && <Link className="btn btn-line" href={pageLink(page + 1)}>Older</Link>}
      </div>
    </>
  );
}
