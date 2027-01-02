import { and, desc, eq, ne, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { saveDeck } from "@/app/actions/study";
import { AiForm, AiOff } from "@/components/ai-button";
import { ActionForm, Submit } from "@/components/form";
import { PageHead } from "@/components/head";
import { SubjectField } from "@/components/pick";
import { getDb } from "@/db";
import { cardReviews, cards, decks, users } from "@/db/schema";
import { aiReady } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { today } from "@/lib/dates";

export const metadata: Metadata = { title: "Flashcards" };

export default async function Page() {
  const user = await requireUser();
  const db = await getDb();
  const list = (where: ReturnType<typeof and>) => db.select({
    id: decks.id, title: decks.title, subject: decks.subject, shared: decks.shared, approved: decks.approved, hidden: decks.hidden, owner: users.name,
    total: sql<number>`count(${cards.id})::int`,
    due: sql<number>`count(*) filter (where ${cardReviews.dueOn} is null or ${cardReviews.dueOn} <= ${today()})::int`,
    started: sql<number>`count(${cardReviews.cardId})::int`,
  }).from(decks).innerJoin(users, eq(users.id, decks.ownerId)).innerJoin(cards, eq(cards.deckId, decks.id))
    .leftJoin(cardReviews, and(eq(cardReviews.cardId, cards.id), eq(cardReviews.userId, user.id)))
    .where(where).groupBy(decks.id, users.name).orderBy(desc(decks.createdAt)).limit(40);
  const [mine, shared] = await Promise.all([
    list(eq(decks.ownerId, user.id)),
    list(and(eq(decks.shared, true), eq(decks.approved, true), eq(decks.hidden, false), ne(decks.ownerId, user.id), eq(users.suspended, false))),
  ]);
  const row = (d: (typeof mine)[number], own: boolean) => (
    <li key={d.id} className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0"><h3><Link className="hover:underline" href={`/flashcards/${d.id}`}>{d.title}</Link></h3>
        <p className="hint">{d.subject}, {d.total} cards{own ? d.shared && (d.approved && !d.hidden ? ", shared" : ", waiting for a moderator") : `, by ${d.owner}`}</p></div>
      <Link className={`btn ${d.due ? "btn-main" : "btn-line"}`} href={`/flashcards/${d.id}`}>{d.due ? `Review ${d.due}` : "Up to date"}</Link>
    </li>
  );
  return (
    <>
      <PageHead title="Flashcards">Cards you remember wait longer before they return. Cards you miss come back the same day.</PageHead>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-10">
          <section><h2>Your decks</h2>
            <ul className="rows mt-2 border-y border-line">{mine.map((d) => row(d, true))}{!mine.length && <li className="py-6">You have no decks yet. Make one with AI, or write your own below.</li>}</ul>
          </section>
          {shared.length > 0 && <section><h2>Shared by members</h2><ul className="rows mt-2 border-y border-line">{shared.map((d) => row(d, false))}</ul></section>}
          <details className="panel"><summary className="font-display text-xl text-navy">Write your own deck</summary>
            <ActionForm action={saveDeck} className="mt-5 space-y-4">
              <label className="block"><span className="label">Title</span><input className="field" name="title" required maxLength={80} /></label>
              <SubjectField first={user.subjects} />
              <label className="block"><span className="label">Cards</span><textarea className="field" name="cards" rows={7} required placeholder={"Capital of Nigeria = Abuja\nChemical symbol for gold = Au"} /><span className="hint">One card on each line, with = between the question and the answer.</span></label>
              <Submit>Save deck</Submit>
            </ActionForm>
          </details>
        </div>
        <section className="panel order-first self-start lg:order-none">
          <h2 className="mb-4">Make a deck with AI</h2>
          {aiReady() ? <AiForm url="/api/ai/deck" label="Write my cards" busy="Writing your cards" goTo="/flashcards/:id">
            <SubjectField first={user.subjects} />
            <label className="block"><span className="label">Topic</span><input className="field" name="topic" maxLength={200} required placeholder="Such as parts of the human heart" /></label>
            <p className="hint">You can also make cards from any file in the library.</p>
          </AiForm> : <AiOff />}
        </section>
      </div>
    </>
  );
}
