import { addDays, daysBetween } from "./dates";

type StreakState = {
  streak: number; bestStreak: number; studyDays: number; restDays: number; lastStudyDay: string | null;
};

export const MAX_REST_DAYS = 2;

/**
 * Counts a study day. Rest days cover missed days, so one bad day does not
 * wipe out weeks of work. Every seventh day in a row earns one, up to two.
 */
export function studyOn(state: StreakState, day: string): StreakState {
  if (state.lastStudyDay && state.lastStudyDay >= day) return state;
  const missed = state.lastStudyDay ? daysBetween(state.lastStudyDay, day) - 1 : 0;
  const covered = missed <= state.restDays;
  const streak = state.lastStudyDay && covered ? state.streak + 1 : 1;
  const left = covered ? state.restDays - missed : state.restDays;
  return {
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    studyDays: state.studyDays + 1,
    restDays: Math.min(MAX_REST_DAYS, left + (streak % 7 === 0 ? 1 : 0)),
    lastStudyDay: day,
  };
}

/** The streak to show now: zero once the missed days can no longer be covered. */
export function liveStreak(state: Pick<StreakState, "streak" | "restDays" | "lastStudyDay">, day: string) {
  if (!state.lastStudyDay) return 0;
  return daysBetween(state.lastStudyDay, day) - 1 <= state.restDays ? state.streak : 0;
}

/** Level n starts at 50·n·(n−1) points: 0, 100, 300, 600, 1000... */
export function levelFor(xp: number) {
  const level = Math.floor((1 + Math.sqrt(1 + (4 * xp) / 50)) / 2);
  const start = 50 * level * (level - 1);
  const next = 50 * (level + 1) * level;
  return { level, start, next, progress: (xp - start) / (next - start) };
}

const GAPS = [1, 2, 4, 8, 16, 32];

/** Leitner boxes: a remembered card waits longer each time, a missed one starts again. */
export function nextReview(box: number, remembered: boolean, day: string) {
  const next = remembered ? Math.min(box + 1, GAPS.length) : 0;
  return { box: next, dueOn: next === 0 ? day : addDays(day, GAPS[next - 1]!) };
}

/**
 * Picks the same questions for everyone on a given day. The bank is dealt like a pack of cards:
 * no question comes back until the pack is finished, and then it is shuffled again.
 */
export function pickDaily<T extends { id: string }>(pool: T[], day: string, count: number): T[] {
  const hash = (text: string) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h ^= h >>> 15;
    h = Math.imul(h, 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  };
  const deals = Math.max(1, Math.floor(pool.length / count));
  const dayNumber = daysBetween("1970-01-01", day);
  const round = Math.floor(dayNumber / deals);
  const start = (dayNumber % deals) * count;
  return pool
    .map((q) => ({ q, order: hash(`${round}:${q.id}`) }))
    .sort((a, b) => a.order - b.order || a.q.id.localeCompare(b.q.id))
    .slice(start, start + count)
    .map(({ q }) => q);
}

export function shuffle<T>(items: T[]): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}
