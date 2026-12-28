import { and, asc, eq, or } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteDeck, shareDeck } from "@/app/actions/study";
import { PageHead } from "@/components/head";
import { Md } from "@/components/md";
import { Reviewer } from "@/components/reviewer";
import { getDb } from "@/db";
import { cardReviews, cards, decks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { today } from "@/lib/dates";
import { isId } from "@/lib/ids";

export const metadata: Metadata = { title: "Flashcards" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const db = await getDb();
  const [deck] = isId(id) ? await db.select().from(decks).where(and(eq(decks.id, id), or(eq(decks.ownerId, user.id), eq(decks.shared, true)))) : [];
  if (!deck) notFound();
  const list = await db.select({ id: cards.id, front: cards.front, back: cards.back, dueOn: cardReviews.dueOn }).from(cards)
    .leftJoin(cardReviews, and(eq(cardReviews.cardId, cards.id), eq(cardReviews.userId, user.id)))
    .where(eq(cards.deckId, id)).orderBy(asc(cards.position));
  const due = list.filter((c) => !c.dueOn || c.dueOn <= today()).map(({ id, front, back }) => ({ id, front, back }));
  return (
    <div className="max-w-2xl space-y-8">
      <PageHead title={deck.title}>{deck.subject}</PageHead>
      <Reviewer cards={due} />
      <details><summary className="link py-2">See all {list.length} cards</summary>
        <dl className="rows mt-3 border-y border-line">{list.map((c) => <div key={c.id} className="grid gap-1 py-3 sm:grid-cols-2 sm:gap-6"><dt className="font-semibold text-navy"><Md inline>{c.front}</Md></dt><dd><Md inline>{c.back}</Md></dd></div>)}</dl>
      </details>
      {deck.ownerId === user.id && (
        <div className="flex flex-wrap items-start gap-4">
          <form action={shareDeck}><input type="hidden" name="id" value={deck.id} /><button className="btn btn-line">{deck.shared ? "Stop sharing" : "Share with the group"}</button></form>
          <details><summary className="btn text-fail hover:underline">Delete</summary><form action={deleteDeck} className="mt-2"><input type="hidden" name="id" value={deck.id} /><button className="btn btn-line text-fail">Delete this deck</button></form></details>
        </div>
      )}
    </div>
  );
}
