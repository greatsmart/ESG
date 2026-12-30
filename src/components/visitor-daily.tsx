"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { checkDaily } from "@/app/actions/daily";
import type { Level } from "@/lib/constants";
import { PLAYED_KEY, type Played } from "@/lib/visitor";
import { Burst } from "./burst";
import { Md } from "./md";
import { ShareScore, Squares } from "./share-score";

type Item = { subject: string; body: string; options: string[] };
type Mark = { answer: number; explanation: string };

/** Today's five for somebody without an account. The browser remembers the result, and signing up keeps it. */
export function VisitorDaily({ day, level, questions, invite }: { day: string; level: Level; questions: Item[]; invite?: string }) {
  const [played, setPlayed] = useState<Played>({ day, level, answers: [], right: [] });
  const [mark, setMark] = useState<Mark | null>(null);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PLAYED_KEY) ?? "null") as Played | null;
      if (saved?.day !== day || saved.level !== level || !Array.isArray(saved.answers) || !Array.isArray(saved.right)) return;
      setPlayed(saved);
      setAt(saved.answers.length);
    } catch { /* A damaged note is the same as none. */ }
  }, [day, level]);

  async function pick(choice: number) {
    if (picked !== null) return;
    setPicked(choice);
    setError("");
    try {
      const result = await checkDaily(level, day, at, choice);
      if (!result) throw new Error();
      if ("over" in result) {
        setPicked(null);
        return setError("A new day has started. Reload the page for today’s five.");
      }
      setMark(result);
      const next = { day, level, answers: [...played.answers, choice], right: [...played.right, choice === result.answer] };
      setPlayed(next);
      try { localStorage.setItem(PLAYED_KEY, JSON.stringify(next)); } catch { /* Private browsing can refuse. */ }
    } catch {
      setPicked(null);
      setError("That answer did not reach us. Check your connection and choose it again.");
    }
  }

  function next() {
    setAt(at + 1);
    setPicked(null);
    setMark(null);
    heading.current?.focus();
  }

  const question = questions[at];
  const score = played.right.filter(Boolean).length;
  const right = Boolean(mark && picked === mark.answer);
  if (!question) {
    return (
      <section className="rounded-3xl bg-biro p-6 text-white sm:p-8">
        <h2 ref={heading} tabIndex={-1} className="text-5xl! text-white outline-none">{score} out of {questions.length}</h2>
        <Squares marks={played.right} className="mt-4" />
        <p className="mt-4 max-w-[46ch] text-lg text-white/90">Join free and today counts as day one of your streak. New questions come at midnight.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link className="btn btn-gold" href={`/signup${invite ? `?i=${invite}` : ""}`}>Keep my score</Link>
          <ShareScore title="Daily five" score={score} marks={played.right} daily code={invite} level={level} plain />
        </div>
      </section>
    );
  }
  return (
    <section className="rounded-3xl bg-white p-5 text-ink shadow-[0_10px_0_#10214a] sm:p-7">
      <h2 ref={heading} tabIndex={-1} className="hint font-sans! text-[0.95rem]! font-normal! tracking-normal! text-soft! outline-none">{question.subject}, question {at + 1} of {questions.length}</h2>
      <div className="mt-2 text-xl text-navy"><Md>{question.body}</Md></div>
      <div className="mt-5 space-y-2.5">
        {question.options.map((option, i) => (
          <button
            key={`${at}-${i}`} className="choice relative" disabled={picked !== null} onClick={() => pick(i)}
            data-state={mark ? (i === mark.answer ? "right" : i === picked ? "wrong" : undefined) : picked === i ? "picked" : undefined}
          >
            <span className="bubble">{"ABCDE"[i]}</span><Md inline>{option}</Md>
            {right && picked === i && <Burst />}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {error && <p className="mt-4 rounded-md bg-failbg px-3.5 py-2.5 text-fail">{error}</p>}
        {mark && (
          <div className="mt-5">
            <p className={`font-display text-xl ${right ? "text-pass" : "text-fail"}`}>{right ? "Correct" : `Not quite. The answer is ${"ABCDE"[mark.answer]}`}</p>
            <Md>{mark.explanation}</Md>
          </div>
        )}
      </div>
      {mark && <button className="btn btn-main mt-5" onClick={next}>{at === questions.length - 1 ? "See my score" : "Next question"}</button>}
    </section>
  );
}
