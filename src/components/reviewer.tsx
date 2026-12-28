"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { reviewCard } from "@/app/actions/study";
import { Md } from "./md";

type Card = { id: string; front: string; back: string };

export function Reviewer({ cards }: { cards: Card[] }) {
  const [queue, setQueue] = useState(cards);
  const [shown, setShown] = useState(false);
  const [known, setKnown] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const flip = useRef<HTMLButtonElement>(null);
  const card = queue[0];

  async function rate(remembered: boolean) {
    if (!card || busy) return;
    setBusy(true);
    setError("");
    try {
      await reviewCard(card.id, remembered);
      // A missed card goes to the back of this session's pile.
      setQueue(remembered ? queue.slice(1) : [...queue.slice(1), card]);
      if (remembered) setKnown(known + 1);
      setShown(false);
      flip.current?.focus();
    } catch {
      setError("That was not saved. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (!card) {
    return <div className="panel text-center"><h2>{known ? "Deck finished for today" : "Nothing is due today"}</h2><p className="mt-2">{known ? `You remembered ${known} ${known === 1 ? "card" : "cards"}. They will return when you are about to forget them.` : "Come back when the next cards are due, or browse them below."}</p><Link className="btn btn-main mt-5" href="/flashcards">Back to your decks</Link></div>;
  }
  return (
    <div>
      <p className="hint mb-2">{queue.length} left</p>
      <button ref={flip} onClick={() => setShown(!shown)} className="panel grid min-h-64 w-full place-items-center text-center text-xl text-navy">
        <span className="space-y-5">
          <span className="block font-semibold"><Md inline>{card.front}</Md></span>
          {shown ? <span className="block border-t border-line pt-5"><Md inline>{card.back}</Md></span> : <span className="hint block">Say the answer, then tap to check</span>}
        </span>
      </button>
      <p aria-live="polite" className="mt-2 text-fail">{error}</p>
      {shown && <div className="mt-3 grid grid-cols-2 gap-3"><button className="btn btn-line" disabled={busy} onClick={() => rate(false)}>I missed it</button><button className="btn btn-main" disabled={busy} onClick={() => rate(true)}>I remembered</button></div>}
    </div>
  );
}
