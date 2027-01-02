import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./brand";
import { PolicyLinks } from "./policy";

/** The frame around pages anybody can open. */
export function PublicPage({ children, invite }: { children: ReactNode; invite?: string }) {
  return (
    <div className="min-h-dvh bg-foil text-deep">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
        <Brand />
        <Link href={`/signup${invite ? `?i=${invite}` : ""}`} className="btn btn-navy whitespace-nowrap">Join free</Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-4">{children}</main>
      <footer className="bg-deep text-white/80">
        <nav aria-label="More" className="mx-auto flex max-w-3xl flex-wrap gap-x-6 gap-y-2 px-5 pt-7">
          {[["/", "About ESG"], ["/daily", "Today’s five questions"], ["/questions", "Practice questions by subject"]].map(([href, name]) => (
            <Link key={href} href={href!} className="py-1.5 text-white underline underline-offset-4">{name}</Link>
          ))}
          <PolicyLinks className="py-1.5 text-white underline underline-offset-4" />
        </nav>
        <p className="mx-auto max-w-3xl px-5 pb-8 pt-4 text-[0.95rem]">The Exploits Study Group is an independent student community and is not connected to any examination body.</p>
      </footer>
    </div>
  );
}
