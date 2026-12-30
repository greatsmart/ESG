import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteQuiz, startMistakes, startQuiz } from "@/app/actions/study";
import { AiForm, AiOff } from "@/components/ai-button";
import { PageHead } from "@/components/head";
import { SubjectField } from "@/components/pick";
import { getDb } from "@/db";
import { attempts, questions, questionStats, quizzes } from "@/db/schema";
import { aiReady } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { LEVELS, levelOf, SUBJECTS } from "@/lib/constants";
import { ago } from "@/lib/dates";

export const metadata: Metadata = { title: "Practice" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const topic = typeof params.topic === "string" ? params.topic.slice(0, 200) : "";
  const subject = SUBJECTS.find((s) => s === params.subject);
  const db = await getDb();
  const columns = {
    id: quizzes.id, track: quizzes.track, title: quizzes.title, subject: quizzes.subject, createdAt: quizzes.createdAt,
    total: sql<number>`count(${questions.id})::int`,
    known: sql<number>`count(*) filter (where ${questionStats.lastCorrect})::int`,
  };
  const list = (where: ReturnType<typeof eq>) => db.select(columns).from(quizzes)
    .innerJoin(questions, eq(questions.quizId, quizzes.id))
    .leftJoin(questionStats, and(eq(questionStats.questionId, questions.id), eq(questionStats.userId, user.id)))
    .where(where).groupBy(quizzes.id);
  const [bank, mine, recent, [wrong]] = await Promise.all([
    list(eq(quizzes.source, "esg")).orderBy(asc(quizzes.subject)),
    list(eq(quizzes.createdBy, user.id)).orderBy(desc(quizzes.createdAt)).limit(30),
    db.select().from(attempts).where(eq(attempts.userId, user.id)).orderBy(desc(attempts.startedAt)).limit(6),
    db.select({ n: sql<number>`count(*)::int` }).from(questionStats).where(and(eq(questionStats.userId, user.id), eq(questionStats.lastCorrect, false))),
  ]);
  const chosen = (s: string) => (user.subjects.includes(s) ? 0 : 1);
  bank.sort((a, b) => chosen(a.subject) - chosen(b.subject));
  const level = levelOf(user.track);
  const mineToo = bank.filter((q) => q.track === level || q.track === "all");
  const others = bank.filter((q) => !mineToo.includes(q));

  const row = (quiz: (typeof bank)[number], own: boolean) => (
    <li key={quiz.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <div className="min-w-0 flex-1 basis-60">
        <h3>{own ? quiz.title : quiz.subject}</h3>
        <p className="hint">{own ? quiz.subject : quiz.title}. {quiz.known} of {quiz.total} right so far</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <form action={startQuiz} className="flex gap-2">
          <input type="hidden" name="quizId" value={quiz.id} />
          <button className="btn btn-main" name="mode" value="practice">Practise</button>
          <button className="btn btn-line" name="mode" value="exam">Timed</button>
        </form>
        {own && <form action={deleteQuiz}><input type="hidden" name="id" value={quiz.id} /><button className="btn text-fail hover:underline">Delete</button></form>}
      </div>
    </li>
  );

  return (
    <>
      <PageHead title="Practice" action={wrong!.n > 0 && <form action={startMistakes}><button className="btn btn-gold">Fix your mistakes ({wrong!.n})</button></form>}>
        Practise to see the reason after each answer. Choose timed to sit it like an exam and see your marks at the end.
      </PageHead>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-10">
          {mine.length > 0 && <section><h2>Your sets</h2><ul className="rows mt-2 border-y border-line">{mine.map((q) => row(q, true))}</ul></section>}
          <section>
            <h2>{LEVELS[level]} question bank</h2>
            <p className="hint mt-1">Written for this site. For real past papers, open the <Link className="link" href="/library">library</Link>.</p>
            <ul className="rows mt-2 border-y border-line">{mineToo.map((q) => row(q, false))}</ul>
            {others.length > 0 && (
              <details className="mt-4"><summary className="min-h-11 py-2 font-bold text-navy">{level === "university" ? "Refresh the basics with secondary school sets" : "Look ahead with university sets"}</summary>
                <ul className="rows mt-2 border-y border-line">{others.map((q) => row(q, false))}</ul>
              </details>
            )}
          </section>
          {recent.length > 0 && (
            <section>
              <h2>Recent papers</h2>
              <ul className="rows mt-2 border-y border-line">
                {recent.map((a) => (
                  <li key={a.id} className="flex justify-between gap-4 py-3">
                    <Link className="link" href={`/practice/run/${a.id}`}>{a.title}</Link>
                    <span className="hint text-right">{a.finishedAt ? `${a.score}/${a.questionIds.length}` : "Not finished"}, {ago(a.startedAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <section className="panel self-start" id="make">
          <h2 className="mb-4">Make a set with AI</h2>
          {aiReady() ? (
            <AiForm url="/api/ai/quiz" label="Write my questions" busy="Writing your questions" goTo="/practice?made=:id">
              <SubjectField value={subject} first={user.subjects} />
              <label className="block"><span className="label">Topic</span><input className="field" name="topic" maxLength={200} defaultValue={topic} placeholder="Such as simultaneous equations" /></label>
              <div className="grid grid-cols-[1.7fr_1fr] gap-3">
                <label className="block"><span className="label">Level</span>
                  <select className="field" name="level" defaultValue="exam standard"><option value="easy">Easy</option><option value="exam standard">Exam standard</option><option value="hard">Hard</option></select>
                </label>
                <label className="block"><span className="label">Questions</span>
                  <select className="field" name="count" defaultValue="10"><option>5</option><option>10</option><option>15</option></select>
                </label>
              </div>
              <p className="hint">AI can make mistakes. If an answer looks wrong, check it with a textbook or ask on the board.</p>
            </AiForm>
          ) : <AiOff />}
        </section>
      </div>
    </>
  );
}
