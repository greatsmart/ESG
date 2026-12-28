import "server-only";
import { and, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { materials, type User } from "@/db/schema";
import { isStaff } from "./auth";
import { isId } from "./ids";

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
