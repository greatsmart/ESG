import { and, asc, count, desc, eq, isNotNull, lte, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { startDaily, startMistakes } from "@/app/actions/study";
import { InviteCard } from "@/components/invite-card";
import { Laurel } from "@/components/laurel";
import { Reminders } from "@/components/reminders";
import { SolvauraCard } from "@/components/solvaura-ad";
import { getDb } from "@/db";
import { attempts, cardReviews, cards, decks, plans, posts } from "@/db/schema";
import { deckOpenTo } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { LEVELS, levelOf } from "@/lib/constants";
import { ago, daysBetween, today } from "@/lib/dates";
import { inviteCode, invitedCount } from "@/lib/invites";
import { publicKey } from "@/lib/push";
import { weakTopics } from "@/lib/queries";
import { levelFor, liveStreak } from "@/lib/rules";
import { DAILY_COUNT } from "@/lib/study";

export const metadata: Metadata = { title: "Home" };

export default async function Page() {
  const user = await requireUser();
  const db = await getDb();
  const day = today();
  const [[daily], [due], [plan], weak, open, code, joined, pushKey] = await Promise.all([
    db.select().from(attempts).where(and(eq(attempts.userId, user.id), eq(attempts.kind, "daily"), eq(attempts.day, day))),
    db.select({ n: count() }).from(cardReviews).innerJoin(cards, eq(cards.id, cardReviews.cardId)).innerJoin(decks, eq(decks.id, cards.deckId))
      .where(and(eq(cardReviews.userId, user.id), lte(cardReviews.dueOn, day), deckOpenTo(user))),
    db.select().from(plans).where(eq(plans.userId, user.id)),
    weakTopics(user.id, 4),
    db.select({ id: posts.id, title: posts.title, subject: posts.subject, createdAt: posts.createdAt, n: posts.replyCount })
      .from(posts).where(and(eq(posts.hidden, false), eq(posts.held, false), eq(posts.kind, "question"), isNotNull(posts.authorId)))
      .orderBy(asc(posts.replyCount), desc(posts.createdAt)).limit(4),
    inviteCode(user), invitedCount(user.id), publicKey(),
  ]);
  const streak = liveStreak(user, day);
  const studied = user.lastStudyDay === day;
  const level = levelFor(user.xp);
  const left = user.examDate ? daysBetween(day, user.examDate) : null;
  const next = plan?.data.weeks.flatMap((w, i) => w.tasks.map((t, j) => ({ ...t, key: `${i}.${j}` }))).find((t) => !plan.done.includes(t.key));

  return (
    <div className="space-y-10">
      <section className="grid items-center gap-6 rounded-2xl bg-biro p-5 text-white sm:grid-cols-[11rem_1fr] sm:gap-9 sm:p-8">
        <Laurel count={streak} onDark fresh={studied} label={`Your laurel: ${streak} days in a row`} className="mx-auto w-44">
          <div><p className="font-display text-4xl leading-none text-foil">{streak}</p><p className="text-[0.9rem]">{streak === 1 ? "day" : "days"}</p></div>
        </Laurel>
        <div>
          <h1 className="text-white">Hey, {user.name.split(" ")[0]}</h1>
          <p className="mt-2 text-lg text-white/90">
            {studied ? "You showed up. Today’s leaf is on your laurel." : streak ? "Your streak is waiting. Five questions keep it alive." : user.bestStreak > 0 ? `Good to see you back. Your best run is ${user.bestStreak} ${user.bestStreak === 1 ? "day" : "days"}. Five questions start the next one.` : "Five questions. Two minutes. Your first leaf."}
            {user.restDays > 0 && streak > 0 && ` You have ${user.restDays} rest ${user.restDays === 1 ? "day" : "days"} in hand.`}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            {daily?.finishedAt
              ? <Link href={`/practice/run/${daily.id}`} className="btn btn-gold">Review today’s five ({daily.score}/{daily.questionIds.length})</Link>
              : <form action={startDaily}><button className="btn btn-gold">{daily ? "Finish the daily five" : `Start the daily five`}</button></form>}
            {!daily?.finishedAt && <span className="text-white/85">{DAILY_COUNT} questions, the same ones for everyone at {LEVELS[levelOf(user.track)].toLowerCase()} level today</span>}
          </div>
        </div>
      </section>

      <section aria-label="Your progress" className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        <div>
          <div className="flex items-baseline justify-between"><h2>Level {level.level}</h2><span className="hint">{user.xp} points</span></div>
          <div className="mt-2.5 h-2.5 rounded-full bg-line" role="progressbar" aria-label="Progress to the next level" aria-valuenow={Math.round(level.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-gold" style={{ width: `${level.progress * 100}%` }} />
          </div>
          <p className="hint mt-2">{level.next - user.xp} points to level {level.level + 1}</p>
        </div>
        <div>
          <h2>{left === null ? "When is your exam?" : left > 0 ? `${left} ${left === 1 ? "day" : "days"} to your exam` : left === 0 ? "Your exam is today" : "Your exam date has passed"}</h2>
          <p className="mt-2">
            {left === null || left < 0 ? <Link className="link" href="/profile">Set your exam date</Link>
              : left === 0 ? "Read each question twice. You are ready."
              : next ? <>Next in your plan: {next.task} <Link className="link" href="/plan">Open plan</Link></>
              : <Link className="link" href="/plan">{plan ? "Every task is done. Make a new plan" : "Make a study plan"}</Link>}
          </p>
        </div>
      </section>

      <Reminders publicKey={pushKey} />

      <InviteCard code={code} joined={joined} level={levelOf(user.track)} />

      <SolvauraCard />

      <section className="grid gap-10 md:grid-cols-2">
        <div>
          <h2>Fix these next</h2>
          <ul className="rows mt-3 border-y border-line">
            {due!.n > 0 && <li className="flex items-center justify-between gap-3 py-3"><span>{due!.n} {due!.n === 1 ? "flashcard is" : "flashcards are"} due</span><Link className="link" href="/flashcards">Review</Link></li>}
            {weak.map((t) => <li key={t.subject + t.topic} className="py-3">{t.topic} <span className="hint block">{t.subject}, {t.wrong} to fix</span></li>)}
            {!weak.length && !due!.n && <li className="py-3">Your weak topics will show here after a practice set. <Link className="link" href="/practice">Choose a set</Link></li>}
          </ul>
          {weak.length > 0 && <form action={startMistakes} className="mt-4"><button className="btn btn-line">Retry the questions you missed</button></form>}
        </div>
        <div>
          <h2>Someone needs you</h2>
          <ul className="rows mt-3 border-y border-line">
            {open.map((p) => (
              <li key={p.id} className="py-3"><Link className="font-semibold text-navy hover:underline" href={`/board/${p.id}`}>{p.title}</Link>
                <span className="hint block">{p.subject}, {ago(p.createdAt)}, {p.n} {p.n === 1 ? "reply" : "replies"}</span></li>
            ))}
            {!open.length && <li className="py-3">No questions yet. <Link className="link" href="/board/new">Ask the first one</Link></li>}
          </ul>
        </div>
      </section>
    </div>
  );
}
