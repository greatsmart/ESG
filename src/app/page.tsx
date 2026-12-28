import Image from "next/image";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Laurel } from "@/components/laurel";
import { TryOne } from "@/components/try-one";
import { currentUser } from "@/lib/auth";
import { SITE } from "@/lib/constants";

const INSIDE = [
  ["Library", "Past questions, notes and textbooks that members share. A moderator checks each one before it appears."],
  ["Practice", "Sets by subject, with the reason behind every answer. Sit them at your own pace or against the clock."],
  ["Question board", "Post the question that has you stuck. Other students reply, and you mark the answer that helped."],
  ["AI tutor", "Ask in your own words or send a photo of the question. It works through the steps with you."],
  ["Flashcards", "Write your own or make them from your notes. The cards you miss come back sooner."],
  ["Study plan", "Give your exam date and free hours, and get a week-by-week plan you can tick off."],
] as const;

export default async function Landing() {
  const user = await currentUser();
  return (
    <>
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Brand dark />
          <nav className="flex items-center gap-2 sm:gap-4">
            {user
              ? <Link href="/home" className="btn btn-gold">Dashboard</Link>
              : <>
                  <Link href="/login" className="px-2 py-2.5 font-semibold hover:underline">Sign in</Link>
                  <Link href="/signup" className="btn btn-gold">Join free</Link>
                </>}
          </nav>
        </div>
      </header>
      <main>
        <section className="bg-navy text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14 lg:pb-24 lg:pt-14">
            <div>
              <h1 className="text-white" style={{ fontSize: "clamp(2.5rem, 1.6rem + 3.6vw, 4.1rem)", lineHeight: 1.04 }}>
                Don’t prepare for this exam alone.
              </h1>
              <p className="mt-5 max-w-[46ch] text-lg text-white/90">
                The Exploits Study Group is where students share past questions, solve problems together and practise a little every day.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={user ? "/home" : "/signup"} className="btn btn-gold">{user ? "Continue studying" : "Create your account"}</Link>
                <a href={SITE.whatsapp} target="_blank" rel="noopener" className="btn border border-white/50 text-white hover:border-white">Join the WhatsApp group</a>
              </div>
            </div>
            <TryOne />
          </div>
        </section>

        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
            <h2 className="max-w-[18ch] text-4xl">Everything the group shares, in one place</h2>
            <dl className="mt-10 grid gap-x-14 sm:grid-cols-2">
              {INSIDE.map(([name, text]) => (
                <div key={name} className="border-t border-line py-5">
                  <dt className="font-display text-2xl text-navy">{name}</dt>
                  <dd className="mt-1.5 max-w-[52ch]">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section>
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[20rem_1fr] lg:gap-20 lg:py-20">
            <Laurel count={19} label="A laurel with 19 of its 30 leaves in gold" className="mx-auto w-64 md:w-full">
              <p><span className="block font-display text-6xl leading-none text-navy">19</span>days in a row</p>
            </Laurel>
            <div>
              <h2 className="max-w-[20ch] text-4xl">Your laurel grows a leaf for each day you study</h2>
              <p className="mt-4 max-w-[58ch] text-lg">
                It is the wreath from our crest, and thirty days in a row close it. Miss a day and a rest day covers you, because a hard week should not undo a good month.
              </p>
              <p className="mt-3 max-w-[58ch] text-lg">
                Points from practice and from helping others put you on the weekly table, which starts again every Monday.
              </p>
            </div>
          </div>
        </section>

        <Solvaura />

        <section className="bg-navy text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-16 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-4xl text-white">{SITE.motto}</h2>
              <p className="mt-3 max-w-[50ch] text-white/90">Joining is free. Bring the question that has you stuck.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={user ? "/home" : "/signup"} className="btn btn-gold">{user ? "Continue studying" : "Create your account"}</Link>
              <a href={SITE.whatsapp} target="_blank" rel="noopener" className="btn border border-white/50 text-white hover:border-white">Join the WhatsApp group</a>
            </div>
          </div>
        </section>
      </main>
      <footer className="bg-deep text-white/80">
        <div className="mx-auto max-w-6xl px-5 py-8 text-[0.95rem]">
          The Exploits Study Group is an independent student community and is not connected to any examination body.
        </div>
      </footer>
    </>
  );
}

/** An advert. It keeps Solvaura's own colours so nobody takes it for part of the study group. */
function Solvaura() {
  const site = "https://solvaura-showcase.vercel.app";
  return (
    <aside aria-labelledby="solvaura" className="bg-[#f5e9c8] text-[#1c1209]">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div>
          <p className="text-[0.95rem] text-[#3d2b12]">Advert from Solvaura</p>
          <h2 id="solvaura" className="mt-2 text-4xl text-[#1c1209]">Lunch, ordered in a WhatsApp chat</h2>
          <p className="mt-4 max-w-[48ch] text-lg">
            Tell Solvaura what you want to eat, in your own words. It confirms the price, takes the payment and sends a rider with your food.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn bg-[#1c1209] text-[#f5e9c8] hover:bg-black" href="https://wa.me/2348155616492?text=hi" target="_blank" rel="noopener sponsored">Order on WhatsApp</a>
            <a className="btn border border-[#1c1209]/50 hover:border-[#1c1209]" href={site} target="_blank" rel="noopener sponsored">See the Solvaura site</a>
          </div>
          <p className="mt-4 max-w-[48ch] text-[0.95rem] text-[#3d2b12]">For campus deliveries. This is the live service, so an order you confirm is a real one.</p>
        </div>
        <a href={site} target="_blank" rel="noopener sponsored" className="block overflow-hidden rounded-lg border border-[#1c1209]/25">
          <Image src="/solvaura.webp" alt="The Solvaura site, showing an order for jollof rice placed in a WhatsApp chat" width={1200} height={800} sizes="(min-width: 1024px) 560px, 100vw" />
        </a>
      </div>
    </aside>
  );
}
