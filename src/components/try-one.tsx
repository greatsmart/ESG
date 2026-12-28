"use client";

import Link from "next/link";
import { useState } from "react";
import { Burst } from "./burst";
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
    <section aria-label="Try a question" className="rounded-3xl bg-white p-5 text-ink shadow-[0_10px_0_#10214a] sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <p className="hint">{sample.subject}, question {at + 1} of {SAMPLES.length}</p>
        <div className="flex items-center gap-2.5 text-[0.95rem]">
          <span className="hidden sm:inline">{leaves === 0 ? "Answer to grow a leaf" : `${leaves} ${leaves === 1 ? "leaf" : "leaves"} grown`}</span>
          <Laurel count={leaves} fresh label={`${leaves} leaves on your laurel`} className="w-16 shrink-0">
            <span className="font-display text-xl text-navy">{leaves}</span>
          </Laurel>
        </div>
      </div>
      <p className="mt-2 font-display text-2xl leading-snug text-navy">{sample.body}</p>
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {sample.options.map((option, i) => (
          <button
            key={option}
            className="choice relative"
            disabled={picked !== null}
            data-state={picked === null ? undefined : i === sample.answer ? "right" : i === picked ? "wrong" : undefined}
            onClick={() => { setPicked(i); setLeaves((n) => n + 1); }}
          >
            <span className="bubble">{"ABCD"[i]}</span>{option}
            {picked === i && i === sample.answer && <Burst />}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {picked !== null && (
          <div className="mt-4">
            <p><strong>{picked === sample.answer ? "Correct. Easy." : `Not quite. It’s ${sample.options[sample.answer]}.`}</strong> {sample.why}</p>
            {last
              ? <Link href="/signup" className="btn btn-main mt-4">Keep my streak going</Link>
              : <button className="btn btn-main mt-4" onClick={() => { setAt(at + 1); setPicked(null); }}>Next question</button>}
          </div>
        )}
      </div>
    </section>
  );
}
