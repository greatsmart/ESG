import "server-only";
import { and, eq, gte, inArray, like, sql } from "drizzle-orm";
import type { Db } from "@/db";
import {
  attempts, badges, questions, questionStats, quizzes, users, xpEvents, type Attempt,
} from "@/db/schema";
import type { Level } from "./constants";
import { today, weekStart } from "./dates";
import { MAX_REST_DAYS, pickDaily, studyOn } from "./rules";

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export const DAILY_COUNT = 5;

/** Gives points once per key, so repeating the same thing earns nothing extra. */
export async function award(tx: Tx, userId: string, key: string, amount: number) {
  const added = await tx.insert(xpEvents).values({ userId, key, amount, day: today() })
    .onConflictDoNothing().returning({ key: xpEvents.key });
  if (!added.length) return 0;
  await tx.update(users).set({ xp: sql`${users.xp} + ${amount}` }).where(eq(users.id, userId));
  return amount;
}

export async function giveBadge(tx: Tx, userId: string, key: string) {
  await tx.insert(badges).values({ userId, key }).onConflictDoNothing();
}

/**
 * Makes requests from one member wait for each other. "no key update" lets other rows that point at the member
 * be saved meanwhile; a full "update" lock here made requests sent together block each other and fail.
 */
export async function lockMember(tx: Tx, userId: string) {
  const [user] = await tx.select().from(users).where(eq(users.id, userId)).for("no key update");
  return user;
}

/** Marks today as a study day and moves the streak on. */
export async function markStudied(tx: Tx, userId: string) {
  const user = await lockMember(tx, userId);
  if (!user) return;
  const next = studyOn(user, today());
  if (next === user) return;
  const { streak, bestStreak, studyDays, restDays, lastStudyDay } = next;
  await tx.update(users).set({ streak, bestStreak, studyDays, restDays, lastStudyDay })
    .where(eq(users.id, userId));
  if (streak >= 7) await giveBadge(tx, userId, "streak_7");
  if (streak >= 30) await giveBadge(tx, userId, "streak_30");
  if (studyDays === 1 && user.invitedBy) await thankInviter(tx, user.invitedBy, userId);
}

const INVITES_REWARDED_A_WEEK = 5;

/** Once an invited friend has really studied, both of them get a rest day and the inviter gets points. */
async function thankInviter(tx: Tx, inviterId: string, friendId: string) {
  const [thisWeek] = await tx.select({ n: sql<number>`count(*)::int` }).from(xpEvents)
    .where(and(eq(xpEvents.userId, inviterId), like(xpEvents.key, "invite:%"), gte(xpEvents.day, weekStart(today()))));
  const paid = thisWeek!.n < INVITES_REWARDED_A_WEEK && await award(tx, inviterId, `invite:${friendId}`, 50);
  await tx.update(users).set({ restDays: sql`least(${users.restDays} + 1, ${MAX_REST_DAYS})` })
    .where(inArray(users.id, paid ? [inviterId, friendId] : [friendId]));
}

/** The daily five for a level. General sets, such as study skills, are in both. */
export async function dailyQuestions(db: Db, day: string, level: Level) {
  const pool = await db.select({ id: questions.id }).from(questions)
    .innerJoin(quizzes, eq(quizzes.id, questions.quizId)).where(and(eq(quizzes.source, "esg"), inArray(quizzes.track, [level, "all"])));
  return pickDaily(pool, day, DAILY_COUNT).map((q) => q.id);
}

/** Records the daily five someone played before they had an account, so it counts as their first study day. */
export async function keepVisitorDaily(db: Db, userId: string, level: Level, answers: (number | null)[]) {
  const day = today();
  const questionIds = await dailyQuestions(db, day, level);
  const [attempt] = await db.insert(attempts).values({
    userId, title: "Daily five", subject: "Mixed subjects", kind: "daily",
    questionIds, answers: questionIds.map(() => null), day,
  }).onConflictDoNothing().returning({ id: attempts.id });
  if (!attempt) return;
  for (const i of questionIds.keys()) {
    if (answers[i] != null) await answerOne(db, userId, attempt.id, i, answers[i]);
  }
  await finishAttempt(db, userId, attempt.id);
}

/** Loads questions in the order of the ids given. */
export async function loadQuestions(db: Db | Tx, ids: string[]) {
  if (!ids.length) return [];
  const rows = await db.select().from(questions).where(inArray(questions.id, ids));
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

async function recordAnswer(tx: Tx, userId: string, questionId: string, correct: boolean) {
  await tx.insert(questionStats)
    .values({ userId, questionId, seen: 1, correct: correct ? 1 : 0, lastCorrect: correct })
    .onConflictDoUpdate({
      target: [questionStats.userId, questionStats.questionId],
      set: {
        seen: sql`${questionStats.seen} + 1`,
        correct: sql`${questionStats.correct} + ${correct ? 1 : 0}`,
        lastCorrect: correct,
        updatedAt: new Date(),
      },
    });
  return correct ? award(tx, userId, `q:${questionId}`, 5) : 0;
}

/** Saves one answer in practice, or closes the paper and marks everything in an exam. */
export async function answerOne(db: Db, userId: string, attemptId: string, index: number, choice: number) {
  return db.transaction(async (tx) => {
    const attempt = await lockAttempt(tx, userId, attemptId);
    if (!attempt || attempt.finishedAt) return null;
    // A timed paper closes at its end time, with half a minute for slow connections.
    if (attempt.minutes && Date.now() > attempt.startedAt.getTime() + attempt.minutes * 60_000 + 30_000) return null;
    const questionId = attempt.questionIds[index];
    if (!questionId) return null;
    const [question] = await loadQuestions(tx, [questionId]);
    if (!question || choice < 0 || choice >= question.options.length) return null;
    const exam = attempt.kind === "exam";
    // In practice the answer is shown straight away, so the first choice stands.
    if (!exam && attempt.answers[index] != null) return null;
    const answers = [...attempt.answers];
    answers[index] = choice;
    await tx.update(attempts).set({ answers }).where(eq(attempts.id, attemptId));
    if (exam) return { saved: true as const };
    const correct = choice === question.answer;
    const xp = await recordAnswer(tx, userId, questionId, correct);
    return { correct, answer: question.answer, explanation: question.explanation, xp };
  });
}

async function lockAttempt(tx: Tx, userId: string, id: string): Promise<Attempt | undefined> {
  const [attempt] = await tx.select().from(attempts)
    .where(and(eq(attempts.id, id), eq(attempts.userId, userId))).for("update");
  return attempt;
}

export async function finishAttempt(db: Db, userId: string, attemptId: string) {
  return db.transaction(async (tx) => {
    const attempt = await lockAttempt(tx, userId, attemptId);
    if (!attempt || attempt.finishedAt) return;
    const list = await loadQuestions(tx, attempt.questionIds);
    const answerOf = new Map(list.map((q) => [q.id, q.answer]));
    const right = attempt.questionIds.map((id, i) => attempt.answers[i] != null && attempt.answers[i] === answerOf.get(id));
    const score = right.filter(Boolean).length;
    if (attempt.kind === "exam") {
      for (const [i, id] of attempt.questionIds.entries()) {
        if (answerOf.has(id)) await recordAnswer(tx, userId, id, right[i]!);
      }
    }
    await tx.update(attempts).set({ score, finishedAt: new Date() }).where(eq(attempts.id, attemptId));
    const answered = attempt.answers.filter((a) => a != null).length;
    if (!answered) return;
    await markStudied(tx, userId);
    if (attempt.kind === "daily") await award(tx, userId, `daily:${attempt.day}`, 20);
    else await award(tx, userId, `set:${today()}`, 10);
    await giveBadge(tx, userId, "first_quiz");
    if (score === attempt.questionIds.length && score >= 5) await giveBadge(tx, userId, "perfect");
    const [known] = await tx.select({ n: sql<number>`count(*)::int` }).from(questionStats)
      .where(and(eq(questionStats.userId, userId), sql`${questionStats.correct} > 0`));
    if (known!.n >= 100) await giveBadge(tx, userId, "century");
  });
}
