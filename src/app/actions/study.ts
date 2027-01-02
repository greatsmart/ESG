"use server";

import { and, eq, inArray, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/components/form";
import { getDb } from "@/db";
import {
  attempts, cardReviews, cards, chatMessages, chats, decks, files, plans, questions, questionStats, quizzes,
} from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { levelOf, SUBJECTS } from "@/lib/constants";
import { today } from "@/lib/dates";
import { isId } from "@/lib/ids";
import { nextReview, shuffle } from "@/lib/rules";
import { answerOne, award, dailyQuestions, finishAttempt, giveBadge, markStudied } from "@/lib/study";
import { mustWait, needsConfirm, tellStaff } from "@/lib/trust";
import { deckOpenTo } from "@/lib/access";

const open = (id: string) => redirect(`/practice/run/${id}`);

export async function startQuiz(data: FormData) {
  const user = await requireUser();
  const quizId = data.get("quizId");
  if (!isId(quizId)) redirect("/practice");
  const db = await getDb();
  const [quiz] = await db.select().from(quizzes)
    .where(and(eq(quizzes.id, quizId), or(eq(quizzes.source, "esg"), eq(quizzes.createdBy, user.id))));
  if (!quiz) redirect("/practice");
  const list = await db.select({ id: questions.id }).from(questions).where(eq(questions.quizId, quiz.id));
  const exam = data.get("mode") === "exam";
  const [attempt] = await db.insert(attempts).values({
    userId: user.id, title: quiz.title, subject: quiz.subject, kind: exam ? "exam" : "practice",
    questionIds: shuffle(list.map((q) => q.id)), answers: list.map(() => null),
    minutes: exam ? Math.max(5, Math.ceil(list.length * 1.5)) : null, day: today(),
  }).returning({ id: attempts.id });
  open(attempt!.id);
}

export async function startDaily() {
  const user = await requireUser();
  const db = await getDb();
  const day = today();
  const questionIds = await dailyQuestions(db, day, levelOf(user.track));
  if (!questionIds.length) redirect("/practice");
  await db.insert(attempts).values({
    userId: user.id, title: "Daily five", subject: "Mixed subjects", kind: "daily",
    questionIds, answers: questionIds.map(() => null), day,
  }).onConflictDoNothing();
  const [attempt] = await db.select({ id: attempts.id }).from(attempts)
    .where(and(eq(attempts.userId, user.id), eq(attempts.kind, "daily"), eq(attempts.day, day)));
  open(attempt!.id);
}

export async function startMistakes() {
  const user = await requireUser();
  const db = await getDb();
  const wrong = await db.select({ id: questionStats.questionId }).from(questionStats)
    .where(and(eq(questionStats.userId, user.id), eq(questionStats.lastCorrect, false)))
    .orderBy(questionStats.updatedAt).limit(10);
  if (!wrong.length) redirect("/practice");
  const [attempt] = await db.insert(attempts).values({
    userId: user.id, title: "Fix your mistakes", subject: "Mixed subjects", kind: "mistakes",
    questionIds: shuffle(wrong.map((q) => q.id)), answers: wrong.map(() => null), day: today(),
  }).returning({ id: attempts.id });
  open(attempt!.id);
}

export async function answerQuestion(attemptId: string, index: number, choice: number) {
  const user = await requireUser();
  if (!isId(attemptId) || !Number.isInteger(index) || !Number.isInteger(choice)) return null;
  return answerOne(await getDb(), user.id, attemptId, index, choice);
}

export async function finishQuiz(attemptId: string) {
  const user = await requireUser();
  if (!isId(attemptId)) return;
  await finishAttempt(await getDb(), user.id, attemptId);
  revalidatePath("/", "layout");
  redirect(`/practice/run/${attemptId}`);
}

export async function deleteQuiz(data: FormData) {
  const user = await requireUser();
  const id = data.get("id");
  if (isId(id)) await (await getDb()).delete(quizzes).where(and(eq(quizzes.id, id), eq(quizzes.createdBy, user.id)));
  revalidatePath("/practice");
}

export async function saveDeck(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const title = String(data.get("title") ?? "").trim().slice(0, 80);
  const subject = String(data.get("subject"));
  const pairs = String(data.get("cards") ?? "").slice(0, 40_000).split("\n").flatMap((line) => {
    const at = line.indexOf("=");
    const front = line.slice(0, at).trim();
    const back = line.slice(at + 1).trim();
    return at > 0 && front && back ? [{ front, back }] : [];
  }).slice(0, 100);
  if (title.length < 2) return { error: "Give the deck a title." };
  if (!SUBJECTS.includes(subject)) return { error: "Choose a subject." };
  if (!pairs.length) return { error: "Write at least one card, with = between the question and the answer." };
  const db = await getDb();
  const id = await db.transaction(async (tx) => {
    const [deck] = await tx.insert(decks).values({ ownerId: user.id, title, subject }).returning({ id: decks.id });
    await tx.insert(cards).values(pairs.map((card, position) => ({ ...card, position, deckId: deck!.id })));
    return deck!.id;
  });
  redirect(`/flashcards/${id}`);
}

export async function shareDeck(data: FormData) {
  const user = await requireUser();
  const id = data.get("id");
  if (!isId(id)) return;
  if (needsConfirm(user)) redirect("/profile");
  const db = await getDb();
  // Cards cannot be changed later, so a deck that was approved once stays approved.
  const free = !(await mustWait(db, user));
  const [deck] = await db.update(decks).set({ shared: sql`not ${decks.shared}`, ...(free && { approved: true }) })
    .where(and(eq(decks.id, id), eq(decks.ownerId, user.id))).returning();
  if (deck?.shared && !deck.approved) after(tellStaff);
  revalidatePath("/flashcards", "layout");
}

export async function deleteDeck(data: FormData) {
  const user = await requireUser();
  const id = data.get("id");
  if (isId(id)) await (await getDb()).delete(decks).where(and(eq(decks.id, id), eq(decks.ownerId, user.id)));
  redirect("/flashcards");
}

export async function deleteChat(data: FormData) {
  const user = await requireUser();
  const id = data.get("id");
  if (!isId(id)) return;
  await (await getDb()).transaction(async (tx) => {
    const [chat] = await tx.select({ id: chats.id }).from(chats).where(and(eq(chats.id, id), eq(chats.userId, user.id)));
    if (!chat) return;
    const photos = (await tx.select({ id: chatMessages.imageId }).from(chatMessages).where(eq(chatMessages.chatId, id))).flatMap((m) => m.id ?? []);
    await tx.delete(chats).where(eq(chats.id, id));
    if (photos.length) await tx.delete(files).where(and(inArray(files.id, photos), eq(files.ownerId, user.id)));
  });
  redirect("/tutor");
}

export async function reviewCard(cardId: string, remembered: boolean) {
  const user = await requireUser();
  if (!isId(cardId)) return;
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [card] = await tx.select({ id: cards.id }).from(cards).innerJoin(decks, eq(decks.id, cards.deckId))
      .where(and(eq(cards.id, cardId), deckOpenTo(user)));
    if (!card) return;
    const [seen] = await tx.select().from(cardReviews)
      .where(and(eq(cardReviews.userId, user.id), eq(cardReviews.cardId, cardId))).for("update");
    const next = nextReview(seen?.box ?? 0, remembered === true, today());
    await tx.insert(cardReviews).values({ userId: user.id, cardId, ...next })
      .onConflictDoUpdate({ target: [cardReviews.userId, cardReviews.cardId], set: next });
    await award(tx, user.id, `card:${cardId}:${today()}`, 1);
    await markStudied(tx, user.id);
    const [total] = await tx.select({ n: sql<number>`count(*)::int` }).from(cardReviews).where(eq(cardReviews.userId, user.id));
    if (total!.n >= 50) await giveBadge(tx, user.id, "recall_50");
  });
}

export async function tickTask(key: string, done: boolean) {
  const user = await requireUser();
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [plan] = await tx.select().from(plans).where(eq(plans.userId, user.id)).for("update");
    const [week, task] = String(key).split(".").map(Number);
    if (!plan?.data.weeks[week!]?.tasks[task!]) return;
    const id = `${week}.${task}`;
    const rest = plan.done.filter((k) => k !== id);
    await tx.update(plans).set({ done: done ? [...rest, id] : rest }).where(eq(plans.userId, user.id));
    if (done) {
      await award(tx, user.id, `task:${plan.createdAt.getTime()}:${id}`, 5);
      await markStudied(tx, user.id);
    }
  });
  revalidatePath("/plan");
}
