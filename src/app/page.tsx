import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { FlipCard } from "@/components/flip-card";
import { PolicyLinks } from "@/components/policy";
import { Laurel } from "@/components/laurel";
import { SolvauraAd } from "@/components/solvaura-ad";
import { TryOne } from "@/components/try-one";
import { currentUser } from "@/lib/auth";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Landing() {
  const user = await currentUser();
  const join = <Link href={user ? "/home" : "/signup"} className="btn btn-navy whitespace-nowrap">{user ? "Keep studying" : "Join free"}</Link>;
  return (
    <>
      <div className="bg-foil text-deep">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-4 sm:gap-4 sm:px-5">
          <Brand />
          <nav className="flex items-center gap-1 sm:gap-4">
            {!user && <Link href="/login" className="whitespace-nowrap px-1 py-2.5 font-bold sm:px-2 hover:underline">Sign in</Link>}
            {join}
          </nav>
        </header>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14 lg:pb-28 lg:pt-12">
          <div>
            <h1 style={{ fontSize: "clamp(3.2rem, 1.9rem + 4.6vw, 5.3rem)", lineHeight: 0.92, letterSpacing: "-0.025em" }}>
              <span className="block">You’re not cooked.</span> <span className="block">You’ve got us.</span>
            </h1>
            <p className="mt-6 max-w-[40ch] text-xl">
              For secondary school and university students: past questions, daily practice, Navon the AI tutor and a whole group who actually reply. All free.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={user ? "/home" : "/signup"} className="btn btn-main">{user ? "Keep studying" : "Start my streak"}</Link>
              <a href={SITE.whatsapp} target="_blank" rel="noopener" className="btn border-2 border-navy hover:bg-white/40">Join the WhatsApp group</a>
            </div>
          </div>
          <TryOne />
        </section>
      </div>

      <main>
        <section className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
          <h2 className="max-w-[16ch] text-5xl sm:text-6xl">Study like it’s a group project that works</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-6">
            <Tile className="bg-biro text-white md:col-span-3" title="Five questions a day, the same five for everyone at your level" text="Finish them, then send your squares to the group chat. No spoilers, just pressure.">
              <div className="w-fit rounded-xl bg-white/12 p-4">
                <p className="font-display text-xl">Daily five: 4/5</p>
                <div className="mt-2 flex gap-1.5" aria-hidden>{[1, 1, 0, 1, 1].map((right, i) => <span key={i} className={`size-9 rounded-lg ${right ? "bg-foil" : "bg-white/30"}`} />)}</div>
              </div>
            </Tile>
            <Tile className="bg-white md:col-span-3" title="Snap it. Ask it. Get it." text="Send Navon, our AI tutor, a photo of the question. It takes you through the steps until it clicks.">
              <div className="space-y-2">
                <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-biro px-4 py-2.5 text-white">explain moles like I’m 12</p>
                <p className="w-fit max-w-[34ch] rounded-2xl rounded-bl-sm bg-mist px-4 py-2.5">A dozen eggs is 12 eggs. A mole works the same way, just with a much bigger number. Ready to try one?</p>
              </div>
            </Tile>
            <Tile className="bg-pink md:col-span-2" title="Stuck? Post it" text="Someone in the group has solved it before. You mark the answer that helped.">
              <p className="rounded-xl bg-white p-4 font-semibold">Why do we flip the sign when we divide by a negative?<span className="hint mt-1 block font-normal">3 replies, answered</span></p>
            </Tile>
            <Tile className="bg-navy text-white md:col-span-2" title="Cards that remember what you forget" text="Make them from your notes. The ones you miss come back sooner.">
              <FlipCard front="Which organelle makes ATP?" back="Mitochondria" />
            </Tile>
            <Tile className="bg-white md:col-span-2" title="A plan for the weeks you have left" text="Give it your exam date and free hours. Tick things off as you go.">
              <ul className="space-y-1.5">
                {[["Quadratic equations", true], ["Waves and sound", true], ["Essay practice", false]].map(([task, done]) => (
                  <li key={String(task)} className="flex items-center gap-3">
                    <span aria-hidden className={`size-6 rounded-full border-2 border-navy ${done ? "bg-navy" : ""}`} /><span className={done ? "line-through opacity-70" : "font-semibold"}>{task}</span>
                  </li>
                ))}
              </ul>
            </Tile>
            <Tile className="bg-foil md:col-span-6" title="Past questions without begging in five group chats" text="Members share past papers, notes and textbooks. A moderator checks each one before it goes up." />
          </div>
        </section>

        <SolvauraAd />

        <section className="bg-navy text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[22rem_1fr] lg:gap-20 lg:py-24">
            <Laurel count={19} onDark label="A laurel with 19 of its 30 leaves in gold" className="mx-auto w-72 md:w-full">
              <p><span className="block font-display text-7xl leading-none text-foil">19</span>days in a row</p>
            </Laurel>
            <div>
              <h2 className="max-w-[14ch] text-5xl text-white sm:text-6xl">Show up. Grow a leaf.</h2>
              <p className="mt-5 max-w-[52ch] text-lg text-white/90">
                Every day you study adds a leaf to your laurel. Thirty in a row closes the wreath. Bad day? A rest day covers you, so one miss doesn’t wipe the streak.
              </p>
              <p className="mt-3 max-w-[52ch] text-lg text-white/90">
                Helping people earns points too. The weekly table resets every Monday, so nobody stays on top for free.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-foil">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
            <h2 className="max-w-[14ch]" style={{ fontSize: "clamp(2.8rem, 1.8rem + 4.6vw, 5.2rem)", lineHeight: 0.95 }}>{SITE.motto}</h2>
            <p className="mt-5 text-xl">That’s what TEAM stands for on our crest. Bring the question that has you stuck.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {join}
              <a href={SITE.whatsapp} target="_blank" rel="noopener" className="btn border-2 border-navy hover:bg-white/40">Join the WhatsApp group</a>
            </div>
          </div>
        </section>
      </main>
      <footer className="bg-deep text-white/80">
        <div className="mx-auto max-w-6xl px-5 py-8 text-[0.95rem]">
          <nav aria-label="More" className="mb-5 flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/daily" className="py-1.5 text-white underline underline-offset-4">Today’s five questions</Link>
            <Link href="/questions" className="py-1.5 text-white underline underline-offset-4">Practice questions by subject</Link>
            <PolicyLinks className="py-1.5 text-white underline underline-offset-4" />
          </nav>
          The Exploits Study Group is an independent student community and is not connected to any examination body.
        </div>
      </footer>
    </>
  );
}

function Tile({ title, text, className, children }: { title: string; text: string; className: string; children?: ReactNode }) {
  return (
    <div className={`flex flex-col justify-between gap-7 rounded-3xl p-6 sm:p-7 ${className}`}>
      <div>
        <h3 className="text-3xl text-current">{title}</h3>
        <p className="mt-2.5 max-w-[48ch] text-lg">{text}</p>
      </div>
      {children}
    </div>
  );
}
