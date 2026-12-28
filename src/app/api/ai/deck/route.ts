import { getDb } from "@/db";
import { cards, decks } from "@/db/schema";
import { findMaterial } from "@/lib/access";
import { fileContent, writeDeck } from "@/lib/ai";
import { SUBJECTS } from "@/lib/constants";
import { fail, signedPost, text } from "@/lib/http";

export const maxDuration = 300;

export const POST = signedPost(async (user, body) => {
  const material = body.materialId ? await findMaterial(user, body.materialId) : null;
  if (body.materialId && !material?.fileId) return fail("This material has no file to read.", 404);
  const subject = material?.subject ?? text(body.subject, 60);
  if (!SUBJECTS.includes(subject)) return fail("Choose a subject.");
  const deck = await writeDeck(user, {
    subject, topic: text(body.topic, 200), count: 15,
    source: material?.fileId ? await fileContent(material.fileId) : undefined,
  });
  const db = await getDb();
  const id = await db.transaction(async (tx) => {
    const [row] = await tx.insert(decks).values({ ownerId: user.id, title: deck.title, subject }).returning({ id: decks.id });
    await tx.insert(cards).values(deck.cards.map((card, position) => ({ ...card, position, deckId: row!.id })));
    return row!.id;
  });
  return Response.json({ id });
});
