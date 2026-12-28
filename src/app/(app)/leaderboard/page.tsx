import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/head";
import { requireUser } from "@/lib/auth";
import { TRACKS, type Track } from "@/lib/constants";
import { weekTable } from "@/lib/queries";
import { levelFor } from "@/lib/rules";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function Page({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const user = await requireUser();
  const mine = (await searchParams).group === "mine";
  const rows = await weekTable(mine ? user.track : undefined);
  const track = TRACKS[user.track as Track];
  return (
    <div className="max-w-2xl">
      <PageHead title="This week’s table">Points from practice, flashcards and helping others. It starts again every Monday.</PageHead>
      <nav aria-label="Group" className="mb-4 flex gap-1 border-b border-line">
        {[["/leaderboard", "Everyone", !mine], ["/leaderboard?group=mine", track, mine]].map(([href, name, on]) => (
          <Link key={String(href)} href={String(href)} aria-current={on ? "page" : undefined} className="min-h-11 border-b-3 border-transparent px-3 py-2 aria-[current=page]:border-gold aria-[current=page]:font-semibold aria-[current=page]:text-navy">{name}</Link>
        ))}
      </nav>
      {rows.length ? (
        <ol className="rows border-b border-line">{rows.map((r, i) => (
          <li key={r.id} className={`grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-2 py-3 ${r.id === user.id ? "bg-foil/45" : ""}`}>
            <span className={`font-display text-xl ${i < 3 ? "text-bronze" : "text-soft"}`}>{i + 1}</span>
            <span className="min-w-0"><strong className="block truncate text-navy">{r.name}{r.id === user.id && " (you)"}</strong><span className="hint">Level {levelFor(r.xp).level}, {TRACKS[r.track as Track]}</span></span>
            <span className="font-bold tabular-nums">{r.points}</span>
          </li>
        ))}</ol>
      ) : <p className="py-8">Nobody has points yet this week. <Link className="link" href="/home">Take the daily five</Link> and lead the table.</p>}
      {!user.onLeaderboard && <p className="mt-5">You are hidden from this table. <Link className="link" href="/profile">Change this in your profile</Link></p>}
    </div>
  );
}
