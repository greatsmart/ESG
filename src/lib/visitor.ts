import { LEVELS, type Level } from "./constants";

/** What a visitor's browser remembers about today's five, before they have an account. */
export const PLAYED_KEY = "esg-daily";
export type Played = { day: string; level: Level; answers: (number | null)[]; right: boolean[] };

/** Reads the answers sent with a new account. Anything unexpected, or from another day, is ignored. */
export function readPlayed(raw: unknown, day: string): { level: Level; answers: (number | null)[] } | null {
  if (typeof raw !== "string" || !raw || raw.length > 500) return null;
  try {
    const { day: played, level, answers } = JSON.parse(raw) as Partial<Played>;
    if (played !== day || !level || !Object.hasOwn(LEVELS, level) || !Array.isArray(answers) || answers.length > 10) return null;
    const clean = answers.map((a) => (Number.isInteger(a) && a! >= 0 && a! < 5 ? a : null));
    return clean.some((a) => a !== null) ? { level, answers: clean } : null;
  } catch {
    return null;
  }
}

/** A score from a shared link, or null when the link has none. */
export const readScore = (raw: unknown) => (typeof raw === "string" && /^[0-5]$/.test(raw) ? Number(raw) : null);

/** The level in a daily five link. Secondary is the default, so the short link stays short. */
export const readLevel = (raw: unknown): Level => (raw === "university" ? "university" : "school");

export function dailyLink(level: Level, score: number | null, code?: string) {
  const query = new URLSearchParams();
  if (level === "university") query.set("l", level);
  if (score !== null) query.set("s", String(score));
  if (code) query.set("i", code);
  return `/daily${query.size ? `?${query}` : ""}`;
}
