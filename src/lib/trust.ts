import "server-only";
import { and, count, eq, gt, inArray, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import { decks, materials, posts, replies, reports, users, type User } from "@/db/schema";
import { isStaff } from "./auth";
import { allow } from "./limits";
import { mailOn } from "./mail";
import { notify } from "./push";

/** How many posts, replies or shared decks a moderator looks at before a new member posts freely. */
export const FIRST_CHECKS = 3;
const REPORTS_TO_HIDE = 3;
type Tx = Pick<Db, "select" | "insert" | "update" | "delete">;

export async function mustWait(db: Tx, user: User) {
  if (isStaff(user)) return false;
  const [[a], [b], [c]] = await Promise.all([
    db.select({ n: count() }).from(posts).where(and(eq(posts.authorId, user.id), eq(posts.held, false), eq(posts.hidden, false))),
    db.select({ n: count() }).from(replies).where(and(eq(replies.authorId, user.id), eq(replies.held, false), eq(replies.hidden, false))),
    db.select({ n: count() }).from(decks).where(and(eq(decks.ownerId, user.id), eq(decks.approved, true), eq(decks.hidden, false))),
  ]);
  return a!.n + b!.n + c!.n < FIRST_CHECKS;
}

/** Posting needs a confirmed address, once the site can send email. */
export const needsConfirm = (user: User) => mailOn() && !user.emailConfirmedAt && !isStaff(user);
export const CONFIRM_FIRST = "Confirm your email first. The link is in your inbox, and you can send a new one from your profile.";

/** Tells moderators that something waits, at most once an hour. */
export async function tellStaff() {
  if (!(await allow("staff-told", 1, 3600))) return;
  const db = await getDb();
  const staff = await db.select({ id: users.id }).from(users).where(and(inArray(users.role, ["moderator", "admin"]), eq(users.suspended, false)));
  await Promise.all(staff.map(({ id }) => notify(id, { title: "Something needs a check", body: "A new member’s post or a reported item is waiting.", url: "/admin", tag: "staff" })));
}

/** How many things wait for a moderator. */
export async function waitingCount() {
  const db = await getDb();
  const all = await Promise.all([
    db.select({ n: count() }).from(materials).where(eq(materials.status, "pending")),
    db.select({ n: count() }).from(posts).where(and(eq(posts.held, true), eq(posts.hidden, false))),
    db.select({ n: count() }).from(replies).where(and(eq(replies.held, true), eq(replies.hidden, false))),
    db.select({ n: count() }).from(decks).where(and(eq(decks.shared, true), eq(decks.approved, false), eq(decks.hidden, false))),
    db.select({ n: count() }).from(reports).where(eq(reports.resolved, false)),
  ]);
  return all.reduce((sum, [row]) => sum + row!.n, 0);
}

export type Target = "post" | "reply" | "material" | "deck";

/** Takes something off the site, or puts it back, and keeps the reply count right. */
export async function setShown(tx: Tx, type: Target, id: string, shown: boolean) {
  if (type === "post") await tx.update(posts).set(shown ? { hidden: false, held: false } : { hidden: true }).where(eq(posts.id, id));
  else if (type === "deck") await tx.update(decks).set(shown ? { hidden: false, approved: true } : { hidden: true }).where(eq(decks.id, id));
  else if (type === "material") await tx.update(materials).set({ status: shown ? "approved" : "pending" }).where(eq(materials.id, id));
  else {
    const [row] = await tx.select().from(replies).where(eq(replies.id, id)).for("update");
    if (!row) return;
    const was = !row.hidden && !row.held;
    await tx.update(replies).set(shown ? { hidden: false, held: false } : { hidden: true }).where(eq(replies.id, id));
    if (was !== shown) await tx.update(posts).set({ replyCount: sql`greatest(${posts.replyCount} + ${shown ? 1 : -1}, 0)` }).where(eq(posts.id, row.postId));
  }
  // A person has looked, so the same reports cannot hide it a second time.
  if (shown) await tx.update(reports).set({ resolved: true }).where(eq(reports.targetId, id));
}

/**
 * Hides something after three open reports, until a person has looked. Only members who have been here a week
 * and have studied on three days count, so a few new accounts cannot silence somebody.
 */
export async function hideIfReported(tx: Tx, type: Target, id: string) {
  const [row] = await tx.select({ n: count() }).from(reports).innerJoin(users, eq(users.id, reports.reporterId)).where(and(
    eq(reports.targetId, id), eq(reports.targetType, type), eq(reports.resolved, false), eq(users.suspended, false),
    sql`${users.createdAt} < now() - interval '7 days'`, gt(users.studyDays, 2),
  ));
  if (row!.n < REPORTS_TO_HIDE) return false;
  await setShown(tx, type, id, false);
  return true;
}
