import "server-only";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { questions, questionStats, quizzes, users, xpEvents } from "@/db/schema";
import { today, weekStart } from "./dates";

/** Topics where recent answers were wrong, worst first. */
export async function weakTopics(userId: string, max = 5) {
  const db = await getDb();
  const wrong = sql<number>`count(*) filter (where not ${questionStats.lastCorrect})::int`;
  return db.select({ subject: quizzes.subject, topic: questions.topic, wrong, total: sql<number>`count(*)::int` })
    .from(questionStats)
    .innerJoin(questions, eq(questions.id, questionStats.questionId))
    .innerJoin(quizzes, eq(quizzes.id, questions.quizId))
    .where(eq(questionStats.userId, userId))
    .groupBy(quizzes.subject, questions.topic)
    .having(sql`count(*) filter (where not ${questionStats.lastCorrect}) > 0`)
    .orderBy(desc(wrong)).limit(max);
}

export async function weekTable(track?: string) {
  const db = await getDb();
  const points = sql<number>`sum(${xpEvents.amount})::int`;
  return db.select({ id: users.id, name: users.name, track: users.track, xp: users.xp, points })
    .from(xpEvents).innerJoin(users, eq(users.id, xpEvents.userId))
    .where(and(
      gte(xpEvents.day, weekStart(today())), eq(users.onLeaderboard, true), eq(users.suspended, false),
      track ? eq(users.track, track) : undefined,
    ))
    .groupBy(users.id).orderBy(desc(points), users.name).limit(50);
}
