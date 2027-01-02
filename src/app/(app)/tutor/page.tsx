import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Chat } from "@/components/chat";
import { TutorPage } from "@/components/tutor-page";
import { getDb } from "@/db";
import { questions, questionStats } from "@/db/schema";
import { isMinor } from "@/lib/age";
import { requireUser } from "@/lib/auth";
import { today } from "@/lib/dates";
import { isId } from "@/lib/ids";
import { trainingOn } from "@/lib/navon-training";

export const metadata: Metadata = { title: "Navon, AI tutor" };

export default async function Page({ searchParams }: { searchParams: Promise<{ question?: string }> }) {
  const user = await requireUser();
  const { question: id } = await searchParams;
  let draft = "";
  if (isId(id)) {
    // Only a question this student has already answered, since the draft includes the answer.
    const [row] = await (await getDb()).select({ q: questions }).from(questions)
      .innerJoin(questionStats, and(eq(questionStats.questionId, questions.id), eq(questionStats.userId, user.id)))
      .where(eq(questions.id, id));
    if (row) draft = `Help me understand this question.\n\n${row.q.body}\n${row.q.options.map((o, i) => `${"ABCDE"[i]}. ${o}`).join("\n")}\n\nThe answer given is ${"ABCDE"[row.q.answer]}. Why is it right, and why are the others wrong?`;
  }
  return <TutorPage userId={user.id}><Chat key={draft} chatId={null} initial={[]} draft={draft} training={trainingOn() && !isMinor(user, today())} /></TutorPage>;
}
