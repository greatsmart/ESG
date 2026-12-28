"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { readReply } from "./ai-button";
import { Md } from "./md";

export function StudyGuide({ materialId, saved }: { materialId: string; saved: string | null }) {
  const [text, setText] = useState(saved ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true);
    setError("");
    setText("");
    try {
      const response = await fetch("/api/ai/summary", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ materialId }) });
      await readReply(response, (piece) => setText((t) => t + piece));
    } catch (e) {
      setText("");
      setError((e as Error).message);
    }
    setBusy(false);
  }
  return (
    <div>
      {!text && <button className="btn btn-main" onClick={run} disabled={busy}><Sparkles size={18} aria-hidden />{busy ? "Reading the file…" : "Write a study guide"}</button>}
      {text && <Md>{text}</Md>}
      {text && !busy && <p className="hint mt-4">Written by AI from this file. Check important facts against the original.</p>}
      <p aria-live="polite" className="mt-2 text-fail">{error}</p>
    </div>
  );
}
