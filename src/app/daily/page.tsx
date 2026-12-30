import { eq, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { startDaily } from "@/app/actions/study";
import { PublicPage } from "@/components/public-page";
import { VisitorDaily } from "@/components/visitor-daily";
import { getDb } from "@/db";
import { questions, quizzes } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { LEVELS, SITE, type Level } from "@/lib/constants";
import { showDate, today } from "@/lib/dates";
import { inviterFor } from "@/lib/invites";
import { dailyQuestions } from "@/lib/study";
import { dailyLink, readLevel, readScore } from "@/lib/visitor";

type Props = { searchParams: Promise<{ s?: string; i?: string; l?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { s, l } = await searchParams;
  const score = readScore(s);
  const level = readLevel(l);
  const title = score === null ? `Today’s five ${level === "university" ? "university" : "WAEC and JAMB"} practice questions` : `I got ${score} out of 5. Can you beat that?`;
  const description = "Five questions, two minutes, the same ones for everyone today. No account needed.";
  return {
    title, description, alternates: { canonical: dailyLink(level, null) },
    openGraph: { siteName: SITE.name, type: "website", title, description, images: [{ url: `/daily/card${score === null ? "" : `?s=${score}`}`, width: 1200, height: 630 }] },
  };
}

export default async function Page({ searchParams }: Props) {
  const [{ s, i, l }, user, db] = await Promise.all([searchParams, currentUser(), getDb()]);
  const score = readScore(s);
  const level = readLevel(l);
  const inviter = await inviterFor(i);
  const day = today();
  const ids = await dailyQuestions(db, day, level);
  const rows = ids.length ? await db.select({ id: questions.id, body: questions.body, options: questions.options, subject: quizzes.subject })
    .from(questions).innerJoin(quizzes, eq(quizzes.id, questions.quizId)).where(inArray(questions.id, ids)) : [];
  const list = ids.flatMap((id) => rows.find((r) => r.id === id) ?? []).map(({ subject, body, options }) => ({ subject, body, options }));
  const friend = inviter?.name.split(" ")[0];
  return (
    <PublicPage invite={inviter ? i : undefined}>
      <h1 className="text-5xl! sm:text-6xl!">{score !== null ? `${friend ?? "Your friend"} got ${score} out of 5. Your turn.` : friend ? `${friend} wants you to try today’s five` : "Today’s five"}</h1>
      <p className="mb-5 mt-3 text-lg">{showDate(day)}. The same five questions for everyone, new ones at midnight.</p>
      {!user && (
        <nav aria-label="Level" className="mb-5 flex flex-wrap gap-2">
          {(Object.keys(LEVELS) as Level[]).map((key) => (
            <Link key={key} href={dailyLink(key, null, inviter ? i : undefined)} aria-current={key === level ? "page" : undefined} className="flex min-h-11 items-center rounded-xl border-2 border-navy px-4 font-bold text-navy aria-[current=page]:bg-navy aria-[current=page]:text-white">{LEVELS[key]}</Link>
          ))}
        </nav>
      )}
      {user
        ? <form action={startDaily}><button className="btn btn-navy">Play and keep your streak</button></form>
        : <VisitorDaily key={level} day={day} level={level} questions={list} invite={inviter ? i : undefined} />}
    </PublicPage>
  );
}
