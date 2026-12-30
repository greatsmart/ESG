import type { Metadata } from "next";
import Link from "next/link";
import { PublicPage } from "@/components/public-page";
import { seedQuizzes } from "@/db/seed-content";
import { LEVELS, type Level } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Free exam practice questions with answers",
  description: "Practice questions with worked answers in Mathematics, English, Physics, Chemistry, Biology, Economics and Government. For WAEC, NECO, JAMB and Post-UTME, and for first-year university courses.",
  alternates: { canonical: "/questions" },
};

export default function Page() {
  return (
    <PublicPage>
      <h1 className="text-5xl! sm:text-6xl!">Practice questions with answers</h1>
      <p className="mt-3 max-w-[56ch] text-lg">Pick a subject, try the questions, then open the answer to see why. We wrote them for revision. They are not copied from past papers.</p>
      {(Object.keys(LEVELS) as Level[]).map((level) => (
        <section key={level} className="mt-9">
          <h2>{LEVELS[level]}</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {seedQuizzes.filter((quiz) => (quiz.track === "all" ? "school" : quiz.track) === level).map((quiz) => (
              <li key={quiz.slug}>
                <Link href={`/questions/${quiz.slug}`} className="block h-full rounded-2xl bg-white p-5 hover:outline-3 hover:outline-navy">
                  <strong className="font-display text-2xl text-navy">{quiz.subject}</strong>
                  <span className="mt-1 block text-ink">{quiz.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </PublicPage>
  );
}
