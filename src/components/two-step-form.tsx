"use client";

import Link from "next/link";
import { useActionState } from "react";
import { giveCode } from "@/app/actions/two-step";

export function TwoStepForm({ first }: { first: boolean }) {
  const [state, run, pending] = useActionState(giveCode, undefined);
  if (state?.spare) {
    return (
      <div role="status" className="panel space-y-4">
        <h2>Done. Now keep these spare codes</h2>
        <p>Each one works once, for a day when you don’t have your phone. Write them down or save them somewhere private. They won’t be shown again.</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-lg">{state.spare.map((code) => <li key={code}>{code.slice(0, 5)}-{code.slice(5)}</li>)}</ul>
        <Link href="/admin" className="btn btn-main">I have saved them</Link>
      </div>
    );
  }
  return (
    <form action={run} className="space-y-5">
      <label className="block"><span className="label">{first ? "The six digits your app shows now" : "Code from your app, or a spare code"}</span>
        <input className="field max-w-60 font-mono text-xl" name="code" inputMode={first ? "numeric" : "text"} autoComplete="one-time-code" required maxLength={12} /></label>
      <button className="btn btn-main" disabled={pending}>{pending ? "Checking…" : "Continue"}</button>
      <div aria-live="polite">{state?.error && <p className="rounded-md bg-failbg px-3.5 py-2.5 text-fail">{state.error}</p>}</div>
    </form>
  );
}
