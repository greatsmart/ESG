import { getDb } from "@/db";
import { questions, quizzes } from "@/db/schema";
import { findMaterial } from "@/lib/access";
import { fileContent, writeQuiz } from "@/lib/ai";
import { SUBJECTS } from "@/lib/constants";
import { fail, signedPost, text } from "@/lib/http";

export const maxDuration = 300;

export const POST = signedPost(async (user, body) => {
  const material = body.materialId ? await findMaterial(user, body.materialId) : null;
  if (body.materialId && !material?.fileId) return fail("This material has no file to read.", 404);
  const subject = material?.subject ?? text(body.subject, 60);
  if (!SUBJECTS.includes(subject)) return fail("Choose a subject.");
  const level = ["easy", "exam standard", "hard"].find((l) => l === body.level) ?? "exam standard";
  const count = [5, 10, 15].find((n) => n === Number(body.count)) ?? 10;
  const written = await writeQuiz(user, {
    subject, level, count, topic: text(body.topic, 200),
    source: material?.fileId ? await fileContent(material.fileId) : undefined,
  });
  const db = await getDb();
  const id = await db.transaction(async (tx) => {
    const [quiz] = await tx.insert(quizzes).values({
      title: written.title, subject, track: user.track, source: "ai", createdBy: user.id, materialId: material?.id,
    }).returning({ id: quizzes.id });
    await tx.insert(questions).values(written.questions.map((q, position) => ({ ...q, position, quizId: quiz!.id })));
    return quiz!.id;
  });
  return Response.json({ id, title: written.title, count: written.questions.length });
});
