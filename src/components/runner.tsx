"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { answerQuestion, finishQuiz } from "@/app/actions/study";
import { Burst } from "./burst";
import { Md } from "./md";

type Marked = { answer: number; explanation: string };
type Item = { topic: string; body: string; options: string[]; marked: Marked | null };

export function Runner({ id, title, exam, questions, answers: saved, endsAt }: {
  id: string; title: string; exam: boolean; questions: Item[]; answers: (number | null)[]; endsAt: number | null;
}) {
  const [answers, setAnswers] = useState(saved);
  const [marks, setMarks] = useState(questions.map((q) => q.marked));
  const [at, setAt] = useState(() => Math.max(0, saved.indexOf(null)));
  const [points, setPoints] = useState(0);
  const [fresh, setFresh] = useState(-1);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const saves = useRef<Promise<unknown>>(Promise.resolve());
  const question = questions[at]!;
  const mark = marks[at];
  const answered = answers.filter((a) => a !== null).length;
  const last = at === questions.length - 1;
  const right = Boolean(mark && answers[at] === mark.answer);
  let run = 0;
  while (at - run >= 0 && marks[at - run] && marks[at - run]!.answer === answers[at - run]) run++;

  function go(to: number) {
    setAt(to);
    setFresh(-1);
    setError("");
    heading.current?.focus();
  }

  function pick(choice: number) {
    if (mark || (busy && !exam)) return;
    const before = answers[at] ?? null;
    const index = at;
    const put = (value: number | null) => setAnswers((list) => list.map((a, i) => (i === index ? value : a)));
    put(choice);
    setError("");
    // Saves go one after another, so a quick change of mind cannot arrive out of order.
    const save = saves.current.then(() => answerQuestion(id, index, choice));
    saves.current = save.catch(() => {});
    start(async () => {
      try {
        const result = await save;
        if (!result) throw new Error();
        if (result.answer !== undefined) {
          setMarks((list) => list.map((m, i) => (i === index ? result : m)));
          setPoints((n) => n + result.xp);
          setFresh(index);
        }
      } catch {
        put(before);
        setError("Your answer was not saved. Check your connection and choose it again.");
      }
    });
  }

  const finish = useCallback(() => {
    start(async () => {
      await saves.current;
      await finishQuiz(id);
    });
  }, [id]);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_15rem]">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="font-display text-xl text-navy">{title}</p>
          {endsAt ? <Clock endsAt={endsAt} onEnd={finish} /> : <span className="hint" aria-live="polite">{points > 0 && `+${points} points`}</span>}
        </div>
        <div className="panel mt-4">
          <h1 ref={heading} tabIndex={-1} className="hint font-sans! font-normal! tracking-normal! outline-none">Question {at + 1} of {questions.length}{!exam && question.topic && `, ${question.topic}`}</h1>
          <div className="mt-2 text-xl text-navy"><Md>{question.body}</Md></div>
          <div className="mt-5 space-y-2.5">
            {question.options.map((option, i) => (
              <button
                key={`${at}-${i}`} className="choice relative" onClick={() => pick(i)} disabled={Boolean(mark)} aria-pressed={answers[at] === i}
                data-state={mark ? (i === mark.answer ? "right" : i === answers[at] ? "wrong" : undefined) : answers[at] === i ? "picked" : undefined}
              >
                <span className="bubble">{"ABCDE"[i]}</span><Md inline>{option}</Md>
                {right && fresh === at && mark!.answer === i && <Burst />}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {error && <p className="mt-4 rounded-md bg-failbg px-3.5 py-2.5 text-fail">{error}</p>}
            {mark && (
              <div className="mt-5">
                <p className={`font-display text-xl ${right ? "text-pass" : "text-fail"}`}>{right ? (run > 1 ? `Correct. ${run} in a row!` : "Correct") : `Not quite. The answer is ${"ABCDE"[mark.answer]}`}</p>
                <Md>{mark.explanation}</Md>
              </div>
            )}
          </div>
          <div className="mt-6 flex flex-wrap justify-between gap-3">
            <button className="btn btn-line" disabled={at === 0} onClick={() => go(at - 1)}>Back</button>
            {last
              ? <button className="btn btn-gold" disabled={busy || answered === 0} onClick={finish}>{busy ? "Saving…" : "Finish and see marks"}</button>
              : <button className="btn btn-main" onClick={() => go(at + 1)}>{exam || mark ? "Next" : "Skip"}</button>}
          </div>
        </div>
      </section>
      <aside aria-label="Answer sheet" className="self-start">
        <h2 className="text-xl!">Answer sheet</h2>
        <p className="hint mb-3">{answered} of {questions.length} answered</p>
        <ol className="grid grid-cols-8 gap-2 lg:grid-cols-5">
          {questions.map((_, i) => (
            <li key={i}>
              <button
                onClick={() => go(i)} aria-current={i === at ? "step" : undefined}
                aria-label={`Question ${i + 1}, ${answers[i] !== null ? "answered" : "not answered"}`}
                className={`grid size-9 place-items-center rounded-full border-2 border-navy font-bold ${answers[i] !== null ? "bg-navy text-white" : "text-navy"} ${i === at ? "outline-3 outline-offset-2 outline-gold" : ""}`}
              >{i + 1}</button>
            </li>
          ))}
        </ol>
        {!last && answered > 0 && <button className="btn btn-line mt-5" disabled={busy} onClick={finish}>Finish now</button>}
      </aside>
    </div>
  );
}

function Clock({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  const ended = useRef(false);
  useEffect(() => {
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0 && !ended.current) {
        ended.current = true;
        onEnd();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [endsAt, onEnd]);
  if (left === null) return null;
  return (
    <p role="timer" className={`text-xl font-bold tabular-nums ${left < 60 ? "text-fail" : "text-navy"}`}>
      {left === 0 ? "Time is up" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left`}
    </p>
  );
}
