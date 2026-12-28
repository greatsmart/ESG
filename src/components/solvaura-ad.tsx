const SITE = "https://solvaura-showcase.vercel.app";
const ORDER = "https://wa.me/2348155616492?text=hi";

/** An advert. The tape, the badge and Solvaura's own colours keep it apart from the study group. */
export function SolvauraAd() {
  return (
    <aside aria-label="Advert for Solvaura" className="bg-[#1c1209] text-[#f5e9c8]">
      <Tape />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 lg:grid-cols-[6fr_5fr] lg:gap-16 lg:py-20">
        <div>
          <p className="flex items-center gap-4">
            <span className="-rotate-6 rounded-xl bg-[#ff6a2b] px-4 py-1.5 font-display text-4xl leading-none text-[#1c1209]">AD</span>
            <span className="text-lg">You’re looking at an advert for Solvaura</span>
          </p>
          <h2 className="mt-6 text-[#f5e9c8]" style={{ fontSize: "clamp(3rem, 2rem + 5vw, 5.5rem)", lineHeight: 0.95 }}>Hungry? Just text it.</h2>
          <p className="mt-5 max-w-[44ch] text-lg">
            Solvaura is food delivery inside WhatsApp. Say what you want the way you’d text a friend. It sends the price, takes the payment and a rider brings it to you on campus.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a className="btn bg-[#ff6a2b] text-[#1c1209] [--edge:#a63c0c] hover:bg-[#ff8148]" href={ORDER} target="_blank" rel="noopener sponsored">Order on WhatsApp</a>
            <a className="btn border-2 border-[#f5e9c8]/50 hover:border-[#f5e9c8]" href={SITE} target="_blank" rel="noopener sponsored">See how Solvaura works</a>
          </div>
          <p className="mt-5 max-w-[48ch] text-[0.95rem] text-[#f5e9c8]/85">It’s the live service, so if you confirm an order you’ll pay for it.</p>
        </div>
        <figure>
          <div className="space-y-2.5 rounded-3xl bg-[#f5e9c8] p-4 text-[#1c1209] sm:p-6">
            <Bubble mine>2 jollof rice and a coke</Bubble>
            <Bubble>Your order: 2 × jollof rice, cola.<br />Food ₦3,200, delivery ₦200.<br /><strong>Total ₦3,400.</strong> Confirm?</Bubble>
            <Bubble mine>yes</Bubble>
            <Bubble><strong>Order confirmed.</strong> Be at Hostel C Gate, 7:20 to 7:30 PM.</Bubble>
          </div>
          <figcaption className="mt-3 text-[0.95rem] text-[#f5e9c8]/85">An example order. Prices depend on the vendor.</figcaption>
        </figure>
      </div>
      <Tape />
    </aside>
  );
}

/** The same advert at the size of a panel, for pages inside the site. */
export function SolvauraCard() {
  return (
    <aside aria-label="Advert for Solvaura" className="overflow-hidden rounded-2xl bg-[#1c1209] text-[#f5e9c8]">
      <Tape />
      <div className="flex flex-col gap-5 p-5 sm:p-7 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3.5">
            <span className="-rotate-6 rounded-lg bg-[#ff6a2b] px-3 py-1 font-display text-2xl leading-none text-[#1c1209]">AD</span>
            <h2 className="text-3xl! text-[#f5e9c8]">Hungry? Just text it.</h2>
          </div>
          <p className="mt-3 max-w-[52ch]">Solvaura is food delivery inside WhatsApp. Say what you want, pay in the chat, and a rider brings it to you on campus. It’s the live service, so orders are real.</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3 md:flex-col">
          <a className="btn bg-[#ff6a2b] text-[#1c1209] [--edge:#a63c0c] hover:bg-[#ff8148]" href={ORDER} target="_blank" rel="noopener sponsored">Order on WhatsApp</a>
          <a className="btn border-2 border-[#f5e9c8]/50 hover:border-[#f5e9c8]" href={SITE} target="_blank" rel="noopener sponsored">How it works</a>
        </div>
      </div>
    </aside>
  );
}

function Bubble({ mine = false, children }: { mine?: boolean; children: React.ReactNode }) {
  return <p className={`w-fit max-w-[88%] rounded-2xl px-4 py-2.5 ${mine ? "ml-auto rounded-br-sm bg-[#ffb48f]" : "rounded-bl-sm bg-white"}`}>{children}</p>;
}

function Tape() {
  return (
    <div className="ad-tape bg-[#ff6a2b] py-2 font-display text-xl text-[#1c1209]" aria-hidden>
      <div>{Array.from({ length: 24 }, (_, i) => <span key={i} className="mx-5">Advert <span className="mx-5">Solvaura</span></span>)}</div>
    </div>
  );
}
