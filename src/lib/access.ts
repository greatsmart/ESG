import "server-only";
import { and, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { decks, materials, type User } from "@/db/schema";
import { isStaff } from "./auth";
import { isId } from "./ids";

/** Decks this person may open: their own, and shared ones a moderator has let through. */
export const deckOpenTo = (user: User) => or(
  eq(decks.ownerId, user.id),
  and(eq(decks.shared, true), eq(decks.hidden, false), isStaff(user) ? undefined : eq(decks.approved, true)),
);

/** Finds a material this person may open: approved, their own, or any for staff. */
export async function findMaterial(user: User, id: unknown) {
  if (!isId(id)) return null;
  const db = await getDb();
  const [row] = await db.select().from(materials).where(and(
    eq(materials.id, id),
    isStaff(user) ? undefined : or(eq(materials.status, "approved"), eq(materials.uploaderId, user.id)),
  ));
  return row ?? null;
}
