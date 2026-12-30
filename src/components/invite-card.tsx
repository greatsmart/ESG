"use client";

import { Share2 } from "lucide-react";
import { SITE, type Level } from "@/lib/constants";
import { dailyLink } from "@/lib/visitor";
import { shareText } from "./share-text";

export function InviteCard({ code, joined, level }: { code: string; joined: number; level: Level }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-foil p-5 text-deep sm:p-6">
      <div className="max-w-[52ch]">
        <h2>Bring a friend, get a rest day</h2>
        <p className="mt-1.5">
          They can play today’s five without an account. When they join and finish a study day, you both get a rest day and you get 50 points.
          {joined > 0 && ` ${joined} ${joined === 1 ? "friend has" : "friends have"} joined you so far.`}
        </p>
      </div>
      <button className="btn btn-navy" onClick={() => shareText(`Study with me on ${SITE.name}. Try today’s five questions, no account needed: ${window.location.origin}${dailyLink(level, null, code)}`)}>
        <Share2 size={19} aria-hidden />Invite a friend
      </button>
    </section>
  );
}
