import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Md } from "@/components/md";
import { PublicPage } from "@/components/public-page";
import { seedQuizzes, type SeedQuiz } from "@/db/seed-content";
import { dailyLink } from "@/lib/visitor";

/** Enough to be useful to a visitor, with the rest kept for members. */
const FREE = 4;
type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => seedQuizzes.map(({ slug }) => ({ slug }));

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return seedQuizzes.find((quiz) => quiz.slug === slug) ?? notFound();
};

const name = (quiz: SeedQuiz) => (quiz.track === "university" ? `University ${quiz.subject}` : quiz.subject);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const quiz = await find(params);
  const topics = quiz.questions.slice(0, FREE).map(([topic]) => topic.toLowerCase()).join(", ");
  return {
    title: `${name(quiz)} practice questions and answers`,
    description: `Free ${name(quiz)} practice questions with worked answers: ${topics}.`,
    alternates: { canonical: `/questions/${quiz.slug}` },
  };
}

export default async function Page({ params }: Props) {
  const quiz = await find(params);
  const more = quiz.questions.length - FREE;
  return (
    <PublicPage>
      <p><Link className="underline underline-offset-4" href="/questions">All subjects</Link></p>
      <h1 className="mt-3 text-5xl!">{name(quiz)} practice questions</h1>
      <p className="mt-3 text-lg">{quiz.title}</p>
      <ol className="mt-8 space-y-5">
        {quiz.questions.slice(0, FREE).map(([topic, body, options, answer, explanation], i) => (
          <li key={body} className="panel text-ink">
            <p className="hint">Question {i + 1}, {topic}</p>
            <div className="mt-1.5 text-lg text-navy"><Md>{body}</Md></div>
            <ul className="mt-4 space-y-2">{options.map((option, j) => <li key={option} className="choice"><span className="bubble">{"ABCD"[j]}</span><Md inline>{option}</Md></li>)}</ul>
            <details className="mt-4"><summary className="min-h-11 py-2 font-bold text-navy">Show the answer</summary>
              <p className="mt-1 font-bold text-pass">{"ABCD"[answer]}</p>
              <Md>{explanation}</Md>
            </details>
          </li>
        ))}
      </ol>
      <section className="mt-8 rounded-3xl bg-navy p-6 text-white sm:p-8">
        <h2 className="text-white">{more > 0 ? `${more} more in this set` : "Keep going"}</h2>
        <p className="mt-2 max-w-[48ch]">Members can take the whole set with a timer, keep a streak and retry the ones they missed. It is free.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link className="btn btn-gold" href="/signup">Join free</Link>
          <Link className="btn border-2 border-white/50 hover:border-white" href={dailyLink(quiz.track === "university" ? "university" : "school", null)}>Play today’s five first</Link>
        </div>
      </section>
    </PublicPage>
  );
}
