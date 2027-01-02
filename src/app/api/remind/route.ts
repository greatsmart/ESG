import { eq, lt } from "drizzle-orm";
import { getDb } from "@/db";
import { counters, forgetQueue, sessions } from "@/db/schema";
import { secretsMatch } from "@/lib/auth";
import { forget } from "@/lib/navon-training";
import { remindEveryone } from "@/lib/push";

export const maxDuration = 60;

/** Vercel calls this every evening (see vercel.json) and proves itself with CRON_SECRET. Nobody else can start it. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !secretsMatch(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Not allowed", { status: 401 });
  const db = await getDb();
  await db.delete(counters).where(lt(counters.expiresAt, new Date()));
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  // Closed accounts whose training chats could not be removed at the time.
  for (const { person } of await db.select().from(forgetQueue).limit(50)) {
    if (await forget(person)) await db.delete(forgetQueue).where(eq(forgetQueue.person, person));
  }
  return Response.json({ sent: await remindEveryone() });
}
