import { describe, expect, it } from "vitest";
import { seedQuizzes } from "@/db/seed-content";
import { levelOf, STUDENT_TRACKS, SUBJECTS } from "@/lib/constants";
import { addDays, daysBetween, today, weekStart } from "@/lib/dates";
import { isPushAddress, reminderFor } from "@/lib/reminder";
import { levelFor, liveStreak, nextReview, pickDaily, studyOn } from "@/lib/rules";
import { readPlayed, readScore } from "@/lib/visitor";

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

it("goes through the whole bank before a daily question comes back", () => {
  const pool = Array.from({ length: 40 }, (_, i) => ({ id: `q${i}` }));
  // 40 questions are 8 days of five. This is the first day of a round.
  const first = addDays("1970-01-01", 8 * 2600);
  const seen = Array.from({ length: 8 }, (_, i) => pickDaily(pool, addDays(first, i), 5)).flat().map((q) => q.id);
  expect(new Set(seen).size).toBe(40);
});

describe("reminder", () => {
  const day = "2026-12-30";
  it("says a streak ends only when no rest day is left", () => {
    expect(reminderFor({ streak: 6, restDays: 0, lastStudyDay: "2026-12-29" }, day).title).toBe("Your streak of 6 days ends at midnight");
    expect(reminderFor({ streak: 6, restDays: 1, lastStudyDay: "2026-12-28" }, day).title).toContain("ends at midnight");
    expect(reminderFor({ streak: 6, restDays: 1, lastStudyDay: "2026-12-29" }, day).title).toBe("Today’s five are ready");
  });
  it("does not mention a streak that is gone", () => {
    expect(reminderFor({ streak: 6, restDays: 0, lastStudyDay: "2026-12-20" }, day).body).toContain("Start a new streak");
    expect(reminderFor({ streak: 0, restDays: 1, lastStudyDay: null }, day).body).toContain("Start a new streak");
  });
  it("sends only to real push services", () => {
    expect(isPushAddress("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isPushAddress("https://web.push.apple.com/abc")).toBe(true);
    for (const bad of ["http://fcm.googleapis.com/a", "https://fcm.googleapis.com.evil.com/a", "https://localhost/a", "https://fcm.googleapis.com:8443/a", "nonsense"]) expect(isPushAddress(bad)).toBe(false);
  });
});

describe("visitor's daily five", () => {
  it("keeps answers from today only", () => {
    const raw = JSON.stringify({ day: "2026-12-30", level: "university", answers: [1, 0, 9, "x", 3], right: [] });
    expect(readPlayed(raw, "2026-12-30")).toEqual({ level: "university", answers: [1, 0, null, null, 3] });
    expect(readPlayed(raw, "2026-12-31")).toBeNull();
    for (const bad of ["", "{", "null", null, JSON.stringify({ day: "2026-12-30", level: "school", answers: [] }), JSON.stringify({ day: "2026-12-30", level: "toString", answers: [1] })]) expect(readPlayed(bad, "2026-12-30")).toBeNull();
  });
  it("reads a shared score", () => {
    expect([readScore("4"), readScore("0"), readScore("6"), readScore("<b>"), readScore(undefined)]).toEqual([4, 0, null, null, null]);
  });
});

it("keeps the calendar in Lagos time", () => {
  expect(today(new Date("2026-12-28T22:59:00Z"))).toBe("2026-12-28");
  expect(today(new Date("2026-12-28T23:01:00Z"))).toBe("2026-12-29");
  expect(weekStart("2027-01-03")).toBe("2026-12-28");
  expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
});

it("gives every kind of student a level with enough questions", () => {
  expect(STUDENT_TRACKS.map(levelOf)).toEqual(["school", "school", "school", "university", "university"]);
  for (const level of ["school", "university"]) {
    const sets = seedQuizzes.filter((quiz) => quiz.track === level);
    expect(sets.flatMap((quiz) => quiz.questions).length).toBeGreaterThanOrEqual(50);
  }
  expect(new Set(seedQuizzes.map((quiz) => quiz.slug)).size).toBe(seedQuizzes.length);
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
