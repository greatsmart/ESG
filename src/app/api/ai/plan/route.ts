import { getDb } from "@/db";
import { plans } from "@/db/schema";
import { writePlan } from "@/lib/ai";
import { daysBetween, today } from "@/lib/dates";
import { fail, signedPost, text } from "@/lib/http";
import { weakTopics } from "@/lib/queries";

export const maxDuration = 300;

export const POST = signedPost(async (user, body) => {
  const hours = Number(body.hours);
  if (!Number.isFinite(hours) || hours < 1 || hours > 60) return fail("Enter between 1 and 60 hours a week.");
  const left = user.examDate ? daysBetween(today(), user.examDate) : 0;
  const weeks = left > 0 ? Math.min(12, Math.max(1, Math.ceil(left / 7))) : 6;
  const weak = (await weakTopics(user.id)).map((t) => `${t.subject}: ${t.topic}`);
  const data = await writePlan(user, { weeks, hours, note: text(body.note, 600), weak });
  if (!data.weeks.length) return fail("The AI did not write a usable plan. Try again.", 503);
  const db = await getDb();
  const fresh = { data, done: [], createdAt: new Date() };
  await db.insert(plans).values({ userId: user.id, ...fresh }).onConflictDoUpdate({ target: plans.userId, set: fresh });
  return Response.json({ ok: true });
});
