import { daysBetween } from "./dates";
import { liveStreak } from "./rules";

export type Message = { title: string; body: string; url: string; tag: string };
type Studied = { streak: number; restDays: number; lastStudyDay: string | null };

/** What the evening reminder says. It only claims a streak will end when no rest day is left to cover today. */
export function reminderFor(user: Studied, day: string): Message {
  const streak = liveStreak(user, day);
  const left = user.lastStudyDay ? user.restDays - (daysBetween(user.lastStudyDay, day) - 1) : 0;
  const days = `${streak} ${streak === 1 ? "day" : "days"}`;
  const text = streak === 0
    ? { title: "Today’s five are ready", body: "Five questions, two minutes. Start a new streak." }
    : left === 0
      ? { title: `Your streak of ${days} ends at midnight`, body: "Five questions will save it." }
      : { title: "Today’s five are ready", body: `You are on ${days}. Add today’s leaf.` };
  return { ...text, url: "/home", tag: "daily" };
}

/** Only real push services are allowed, so a made-up address cannot make the server call somewhere else. */
export function isPushAddress(value: string) {
  try {
    const { protocol, hostname, port, username } = new URL(value);
    return protocol === "https:" && !port && !username && (
      hostname === "fcm.googleapis.com"
      || [".push.services.mozilla.com", ".notify.windows.com", ".push.apple.com"].some((end) => hostname.endsWith(end))
    );
  } catch {
    return false;
  }
}
