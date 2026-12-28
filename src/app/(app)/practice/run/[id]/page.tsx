import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Laurel } from "@/components/laurel";
import { Md } from "@/components/md";
import { Runner } from "@/components/runner";
import { getDb } from "@/db";
import { attempts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { today } from "@/lib/dates";
import { isId } from "@/lib/ids";
import { liveStreak } from "@/lib/rules";
import { loadQuestions } from "@/lib/study";

export const metadata: Metadata = { title: "Practice" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const db = await getDb();
  const [attempt] = isId(id) ? await db.select().from(attempts).where(and(eq(attempts.id, id), eq(attempts.userId, user.id))) : [];
  if (!attempt) notFound();
  const list = await loadQuestions(db, attempt.questionIds);
  if (list.length !== attempt.questionIds.length) {
    return <div className="space-y-4"><h1>{attempt.title}</h1><p>The questions in this set were deleted, so it can no longer be opened.</p><Link className="btn btn-main" href="/practice">Choose another set</Link></div>;
  }

  if (!attempt.finishedAt) {
    const exam = attempt.kind === "exam";
    return (
      <Runner
        id={attempt.id} title={attempt.title} exam={exam} answers={attempt.answers}
        endsAt={attempt.minutes ? attempt.startedAt.getTime() + attempt.minutes * 60_000 : null}
        // The answer goes to the browser only once a practice question has been answered.
        questions={list.map((q, i) => ({
          topic: q.topic, body: q.body, options: q.options,
          marked: !exam && attempt.answers[i] != null ? { answer: q.answer, explanation: q.explanation } : null,
        }))}
      />
    );
  }

  const score = attempt.score ?? 0;
  const share = score / list.length;
  const streak = liveStreak(user, today());
  return (
    <div className="space-y-8">
      <section className="grid items-center gap-6 rounded-lg bg-navy p-6 text-white sm:grid-cols-[1fr_9rem] sm:p-8">
        <div>
          <h1 className="text-white">{score} out of {list.length}</h1>
          <p className="mt-2 text-lg text-white/90">{attempt.title}. {share === 1 ? "Every question right." : share >= 0.7 ? "Strong work. Go over the ones you missed." : share >= 0.4 ? "A fair start. The explanations below show what to fix." : "This one needs more time. Read each explanation, then try again in a few days."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/practice" className="btn btn-gold">Choose another set</Link>
            <Link href="/home" className="btn border border-white/50 hover:border-white">Go home</Link>
          </div>
        </div>
        <Laurel count={streak} onDark fresh label={`Your laurel: ${streak} days in a row`} className="mx-auto w-36"><span className="font-display text-3xl text-foil">{streak}</span></Laurel>
      </section>
      <ol className="space-y-5">
        {list.map((q, i) => {
          const mine = attempt.answers[i];
          return (
            <li key={q.id} className="panel">
              <div className="flex justify-between gap-4"><span className="hint">Question {i + 1}{q.topic && `, ${q.topic}`}</span>
                <strong className={mine === q.answer ? "text-pass" : "text-fail"}>{mine === q.answer ? "Correct" : mine == null ? "Not answered" : "Wrong"}</strong></div>
              <div className="mt-1.5 text-lg text-navy"><Md>{q.body}</Md></div>
              <ul className="mt-4 space-y-2">
                {q.options.map((option, j) => (
                  <li key={j} className="choice" data-state={j === q.answer ? "right" : j === mine ? "wrong" : undefined}>
                    <span className="bubble">{"ABCDE"[j]}</span><Md inline>{option}</Md>
                    {j === mine && <span className="hint ml-auto shrink-0">Your answer</span>}
                  </li>
                ))}
              </ul>
              <div className="mt-4"><Md>{q.explanation}</Md></div>
              <Link className="link mt-3 inline-block" href={`/tutor?question=${q.id}`}>Ask the tutor about this</Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
