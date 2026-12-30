"use client";

import { Share2 } from "lucide-react";
import { SITE, type Level } from "@/lib/constants";
import { dailyLink } from "@/lib/visitor";
import { shareText } from "./share-text";

export function Squares({ marks, className = "" }: { marks: boolean[]; className?: string }) {
  return (
    <div role="img" aria-label={`${marks.filter(Boolean).length} right out of ${marks.length}`} className={`flex flex-wrap gap-1.5 ${className}`}>
      {marks.map((right, i) => <span key={i} className={`size-6 rounded-md ${right ? "bg-foil" : "bg-white/25"}`} />)}
    </div>
  );
}

/** Shows which ones were right, never the questions or answers, so a friend can still play. */
export function ShareScore({ title, score, marks, daily, code, level = "school", plain = false }: { title: string; score: number; marks: boolean[]; daily: boolean; code?: string; level?: Level; plain?: boolean }) {
  async function share() {
    const squares = marks.map((right) => (right ? "🟨" : "⬜")).join("").match(/.{1,10}/gu)!.join("\n");
    const text = `${SITE.short} ${title}: ${score}/${marks.length}\n${squares}\n${daily ? "Same five questions for everyone today. Beat that:" : "Your turn:"} ${window.location.origin}${dailyLink(level, daily ? score : null, code)}`;
    await shareText(text);
  }
  return <button onClick={share} className={`btn ${plain ? "border-2 border-white/50 hover:border-white" : "btn-gold"}`}><Share2 size={19} aria-hidden />{daily ? "Challenge your friends" : "Share your score"}</button>;
}
