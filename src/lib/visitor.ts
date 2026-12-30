/** What a visitor's browser remembers about today's five, before they have an account. */
export const PLAYED_KEY = "esg-daily";
export type Played = { day: string; answers: (number | null)[]; right: boolean[] };

/** Reads the answers sent with a new account. Anything unexpected, or from another day, is ignored. */
export function readPlayed(raw: unknown, day: string): (number | null)[] | null {
  if (typeof raw !== "string" || !raw || raw.length > 500) return null;
  try {
    const { day: played, answers } = JSON.parse(raw) as Partial<Played>;
    if (played !== day || !Array.isArray(answers) || answers.length > 10) return null;
    const clean = answers.map((a) => (Number.isInteger(a) && a! >= 0 && a! < 5 ? a : null));
    return clean.some((a) => a !== null) ? clean : null;
  } catch {
    return null;
  }
}

/** A score from a shared link, or null when the link has none. */
export const readScore = (raw: unknown) => (typeof raw === "string" && /^[0-5]$/.test(raw) ? Number(raw) : null);
