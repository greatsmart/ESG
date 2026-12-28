"use client";

import { useState } from "react";

export function FlipCard({ front, back }: { front: string; back: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => setOpen(!open)} className="grid min-h-32 w-full place-content-center rounded-xl bg-white p-4 text-center text-ink">
      <span aria-live="polite" className={open ? "font-display text-3xl text-biro" : "text-lg font-semibold"}>{open ? back : front}</span>
      <span className="hint mt-2 block">{open ? "Tap to turn back" : "Tap to turn it over"}</span>
    </button>
  );
}
