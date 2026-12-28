"use client";

import { useOptimistic, useTransition } from "react";
import { acceptReply, vote } from "@/app/actions/community";

export function Vote({ type, id, count, voted, mine, word }: { type: "post" | "reply"; id: string; count: number; voted: boolean; mine: boolean; word: string }) {
  const [, start] = useTransition();
  const [now, flip] = useOptimistic({ count, voted }, (s) => ({ count: s.count + (s.voted ? -1 : 1), voted: !s.voted }));
  if (mine) return <span className="hint">{count > 0 && `${word}: ${count}`}</span>;
  return (
    <button aria-pressed={now.voted} className={`btn border ${now.voted ? "border-navy bg-navy text-white" : "border-navy/35 bg-white text-navy hover:border-navy"}`}
      onClick={() => start(async () => { flip(undefined); await vote(type, id); })}>{word}{now.count > 0 && <span className="tabular-nums">{now.count}</span>}</button>
  );
}

export function Accept({ id, accepted }: { id: string; accepted: boolean }) {
  const [busy, start] = useTransition();
  return <button className="btn btn-line" disabled={busy} onClick={() => start(() => acceptReply(id))}>{accepted ? "Undo answer" : "This answered it"}</button>;
}
