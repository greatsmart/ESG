"use client";

import Link from "next/link";
import { useState } from "react";
import { Laurel } from "./laurel";

const SAMPLES = [
  {
    subject: "Biology", body: "Two parents are both of genotype AS. What is the chance that a child has genotype SS?",
    options: ["0%", "25%", "50%", "75%"], answer: 1, why: "AS × AS gives AA, AS, AS and SS. One outcome in four is SS.",
  },
  {
    subject: "Mathematics", body: "The first term of an arithmetic progression is 3 and the common difference is 4. What is the 10th term?",
    options: ["36", "40", "39", "43"], answer: 2, why: "The 10th term is 3 + 9 × 4 = 39. The difference is added nine times, not ten.",
  },
  {
    subject: "Government", body: "Nigeria became a republic in",
    options: ["1963", "1960", "1966", "1914"], answer: 0, why: "Independence came in 1960. The republic followed on 1 October 1963.",
  },
];

/** The first thing a visitor can do is answer a question and watch the laurel grow. */
export function TryOne() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [leaves, setLeaves] = useState(0);
  const sample = SAMPLES[at]!;
  const last = at === SAMPLES.length - 1;

  return (
    <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_9rem] lg:grid-cols-[minmax(0,1fr)_11rem]">
      <section aria-label="Try a question" className="rounded-lg bg-white p-5 text-ink sm:p-6">
        <p className="hint">{sample.subject}, question {at + 1} of {SAMPLES.length}</p>
        <p className="mt-1.5 text-lg font-semibold text-navy">{sample.body}</p>
        <div className="mt-4 space-y-2">
          {sample.options.map((option, i) => (
            <button
              key={option}
              className="choice"
              disabled={picked !== null}
              data-state={picked === null ? undefined : i === sample.answer ? "right" : i === picked ? "wrong" : undefined}
              onClick={() => { setPicked(i); setLeaves((n) => n + 1); }}
            >
              <span className="bubble">{"ABCD"[i]}</span>{option}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {picked !== null && (
            <div className="mt-4">
              <p><strong>{picked === sample.answer ? "Correct." : `Not this time. The answer is ${sample.options[sample.answer]}.`}</strong> {sample.why}</p>
              {last
                ? <Link href="/signup" className="btn btn-main mt-4">Create an account to keep going</Link>
                : <button className="btn btn-main mt-4" onClick={() => { setAt(at + 1); setPicked(null); }}>Next question</button>}
            </div>
          )}
        </div>
      </section>
      <div className="flex items-center gap-4 sm:block">
        <Laurel count={leaves} fresh onDark label={`${leaves} leaves on your laurel`} className="w-24 shrink-0 sm:w-full">
          <span className="font-display text-2xl text-foil sm:text-4xl">{leaves}</span>
        </Laurel>
        <p className="text-[0.95rem] text-white/85 sm:mt-3 sm:text-center">
          {leaves === 0 ? "Answer to grow your first leaf." : "Right or wrong, practice grows the laurel."}
        </p>
      </div>
    </div>
  );
}
