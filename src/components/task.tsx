"use client";

import { useOptimistic, useTransition } from "react";
import { tickTask } from "@/app/actions/study";

export function Task({ id, done, subject, task, minutes }: { id: string; done: boolean; subject: string; task: string; minutes: number }) {
  const [, start] = useTransition();
  const [checked, set] = useOptimistic(done);
  return (
    <label className="flex cursor-pointer items-start gap-3.5 py-3">
      <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-navy" checked={checked} onChange={(e) => { const next = e.target.checked; start(async () => { set(next); await tickTask(id, next); }); }} />
      <span className={checked ? "text-soft line-through" : ""}>{task}<span className="hint block">{subject}, {minutes} min</span></span>
    </label>
  );
}
