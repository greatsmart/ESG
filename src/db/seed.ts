import { eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { seedQuizzes } from "./seed-content";

/** Adds the starter question bank. Safe to run again: questions already there are left alone. */
export async function seed(db: PostgresJsDatabase<typeof schema>) {
  for (const quiz of seedQuizzes) {
    await db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: schema.quizzes.id }).from(schema.quizzes)
        .where(eq(schema.quizzes.slug, quiz.slug));
      if (existing) {
        await tx.update(schema.quizzes).set({ track: quiz.track }).where(eq(schema.quizzes.id, existing.id));
        return;
      }
      const [row] = await tx.insert(schema.quizzes)
        .values({ slug: quiz.slug, title: quiz.title, subject: quiz.subject, track: quiz.track, source: "esg" })
        .returning({ id: schema.quizzes.id });
      await tx.insert(schema.questions).values(
        quiz.questions.map(([topic, body, options, answer, explanation], position) => ({
          quizId: row!.id, position, topic, body, options, answer, explanation,
        })),
      );
    });
  }
}
