import { secretsMatch } from "@/lib/auth";
import { remindEveryone } from "@/lib/push";

export const maxDuration = 60;

/**
 * Vercel calls this every evening (see vercel.json). Without CRON_SECRET anybody can call it, so it then
 * works only in the evening. Each member is reminded once a day however often it runs.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    if (!secretsMatch(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Not allowed", { status: 401 });
  } else {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Africa/Lagos" }).format(new Date()));
    if (hour < 18 || hour > 21) return Response.json({ sent: 0, note: "Reminders go out between 6 and 10 in the evening, Lagos time." });
  }
  return Response.json({ sent: await remindEveryone() });
}
