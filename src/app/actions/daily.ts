"use server";

import { getDb } from "@/db";
import { LEVELS, type Level } from "@/lib/constants";
import { today } from "@/lib/dates";
import { dailyQuestions, loadQuestions } from "@/lib/study";

/** Marks one of today's five for a visitor. Nothing is saved, and only today's questions can be asked about. */
export async function checkDaily(level: Level, day: string, index: number, choice: number) {
  if (day !== today()) return { over: true as const };
  if (!Object.hasOwn(LEVELS, level)) return null;
  if (!Number.isInteger(index) || !Number.isInteger(choice)) return null;
  const db = await getDb();
  const id = (await dailyQuestions(db, day, level))[index];
  const [question] = id ? await loadQuestions(db, [id]) : [];
  if (!question || choice < 0 || choice >= question.options.length) return null;
  return { answer: question.answer, explanation: question.explanation };
}
