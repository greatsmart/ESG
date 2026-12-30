import { eq, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import { startDaily } from "@/app/actions/study";
import { PublicPage } from "@/components/public-page";
import { VisitorDaily } from "@/components/visitor-daily";
import { getDb } from "@/db";
import { questions, quizzes } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { SITE } from "@/lib/constants";
import { showDate, today } from "@/lib/dates";
import { inviterFor } from "@/lib/invites";
import { dailyQuestions } from "@/lib/study";
import { readScore } from "@/lib/visitor";

type Props = { searchParams: Promise<{ s?: string; i?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const score = readScore((await searchParams).s);
  const title = score === null ? "Today’s five exam practice questions" : `I got ${score} out of 5. Can you beat that?`;
  const description = "Five questions, two minutes, the same ones for everybody today. No account needed.";
  return {
    title, description, alternates: { canonical: "/daily" },
    openGraph: { siteName: SITE.name, type: "website", title, description, images: [{ url: `/daily/card${score === null ? "" : `?s=${score}`}`, width: 1200, height: 630 }] },
  };
}

export default async function Page({ searchParams }: Props) {
  const [{ s, i }, user, db] = await Promise.all([searchParams, currentUser(), getDb()]);
  const score = readScore(s);
  const inviter = await inviterFor(i);
  const day = today();
  const ids = await dailyQuestions(db, day);
  const rows = ids.length ? await db.select({ id: questions.id, body: questions.body, options: questions.options, subject: quizzes.subject })
    .from(questions).innerJoin(quizzes, eq(quizzes.id, questions.quizId)).where(inArray(questions.id, ids)) : [];
  const list = ids.flatMap((id) => rows.find((r) => r.id === id) ?? []).map(({ subject, body, options }) => ({ subject, body, options }));
  const friend = inviter?.name.split(" ")[0];
  return (
    <PublicPage invite={inviter ? i : undefined}>
      <h1 className="text-5xl! sm:text-6xl!">{score !== null ? `${friend ?? "Your friend"} got ${score} out of 5. Your turn.` : friend ? `${friend} wants you to try today’s five` : "Today’s five"}</h1>
      <p className="mb-7 mt-3 text-lg">{showDate(day)}. The same five questions for everybody, new ones at midnight.</p>
      {user
        ? <form action={startDaily}><button className="btn btn-navy">Play and keep your streak</button></form>
        : <VisitorDaily day={day} questions={list} invite={inviter ? i : undefined} />}
    </PublicPage>
  );
}
