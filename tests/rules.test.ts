import { describe, expect, it } from "vitest";
import { seedQuizzes } from "@/db/seed-content";
import { SUBJECTS } from "@/lib/constants";
import { addDays, daysBetween, today, weekStart } from "@/lib/dates";
import { levelFor, liveStreak, nextReview, pickDaily, studyOn } from "@/lib/rules";

const fresh = { streak: 0, bestStreak: 0, studyDays: 0, restDays: 1, lastStudyDay: null as string | null };

describe("streak", () => {
  it("grows once a day", () => {
    const one = studyOn(fresh, "2026-12-28");
    expect(one.streak).toBe(1);
    expect(studyOn(one, "2026-12-28")).toBe(one);
    expect(studyOn(one, "2026-12-29").streak).toBe(2);
  });
  it("uses a rest day for a missed day, then starts again when none is left", () => {
    const start = { ...fresh, streak: 4, bestStreak: 4, lastStudyDay: "2026-12-28" };
    const rested = studyOn(start, "2026-12-30");
    expect(rested).toMatchObject({ streak: 5, restDays: 0 });
    expect(studyOn(rested, "2027-01-01")).toMatchObject({ streak: 1, bestStreak: 5 });
  });
  it("earns a rest day every seventh day, up to two", () => {
    let state = fresh;
    for (let i = 0; i < 21; i++) state = { ...studyOn(state, addDays("2026-12-01", i)) };
    expect(state).toMatchObject({ streak: 21, restDays: 2 });
  });
  it("shows zero once the gap cannot be covered", () => {
    const state = { streak: 9, restDays: 1, lastStudyDay: "2026-12-20" };
    expect(liveStreak(state, "2026-12-22")).toBe(9);
    expect(liveStreak(state, "2026-12-23")).toBe(0);
  });
});

it("sets level boundaries", () => {
  expect([0, 99, 100, 299, 300].map((xp) => levelFor(xp).level)).toEqual([1, 1, 2, 2, 3]);
});

it("spaces remembered cards and brings missed ones back today", () => {
  expect(nextReview(0, true, "2026-12-28")).toEqual({ box: 1, dueOn: "2026-12-29" });
  expect(nextReview(6, true, "2026-12-28")).toEqual({ box: 6, dueOn: "2027-01-29" });
  expect(nextReview(5, false, "2026-12-28")).toEqual({ box: 0, dueOn: "2026-12-28" });
});

it("picks the same daily questions whatever order the pool comes in", () => {
  const pool = Array.from({ length: 40 }, (_, i) => ({ id: `q${i}` }));
  const a = pickDaily(pool, "2026-12-28", 5);
  expect(pickDaily([...pool].reverse(), "2026-12-28", 5)).toEqual(a);
  expect(pickDaily(pool, "2026-12-29", 5)).not.toEqual(a);
});

it("keeps the calendar in Lagos time", () => {
  expect(today(new Date("2026-12-28T22:59:00Z"))).toBe("2026-12-28");
  expect(today(new Date("2026-12-28T23:01:00Z"))).toBe("2026-12-29");
  expect(weekStart("2027-01-03")).toBe("2026-12-28");
  expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
});

describe("question bank", () => {
  for (const quiz of seedQuizzes) {
    it(quiz.slug, () => {
      expect(SUBJECTS).toContain(quiz.subject);
      for (const [topic, body, options, answer, explanation] of quiz.questions) {
        expect(topic && body && explanation).toBeTruthy();
        expect(new Set(options).size).toBe(4);
        expect(options[answer]).toBeDefined();
      }
    });
  }
});
