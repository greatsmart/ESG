"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { getDb } from "@/db";
import { sessions, twoStep } from "@/db/schema";
import { checkPassword, requireUser, sha256 } from "@/lib/auth";
import { allow } from "@/lib/limits";
import { newSecret, newSpareCodes, stepOf } from "@/lib/totp";

export type TwoStepState = { error?: string; spare?: string[] } | undefined;

/** Gives this device staff powers for a week, after a code from the app or a spare one. */
export async function giveCode(_: TwoStepState, data: FormData): Promise<TwoStepState> {
  const user = await requireUser();
  if (user.staffRole === "member") redirect("/home");
  if (!(await allow(`code:${user.id}`, 6, 900))) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  const typed = String(data.get("code") ?? "").toLowerCase().replace(/[\s-]/g, "");
  const db = await getDb();
  const result = await db.transaction(async (tx): Promise<TwoStepState> => {
    const [row] = await tx.select().from(twoStep).where(eq(twoStep.userId, user.id)).for("update");
    if (!row) return { error: "Reload the page and start again." };
    const step = /^\d{6}$/.test(typed) ? stepOf(row.secret, typed, row.lastStep) : null;
    const spare = !step && row.confirmedAt && typed.length === 10 ? sha256(typed) : null;
    if (!step && !(spare && row.spare.includes(spare))) return { error: "That code is not correct. Use the newest one in your app." };
    const fresh = row.confirmedAt ? null : newSpareCodes();
    await tx.update(twoStep).set({
      ...(step && { lastStep: step }), ...(spare && { spare: row.spare.filter((s) => s !== spare) }),
      ...(fresh && { confirmedAt: new Date(), spare: fresh.map(sha256) }),
    }).where(eq(twoStep.userId, user.id));
    await tx.update(sessions).set({ twoStepAt: new Date() }).where(and(eq(sessions.userId, user.id), eq(sessions.tokenHash, user.sessionHash)));
    return fresh ? { spare: fresh } : undefined;
  });
  if (result) return result;
  redirect("/admin");
}

/** Starts over with a new app. Needs the password and a device that has already given a code. */
export async function newApp(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role === "member") return { error: "Give a code first." };
  if (!(await allow(`password:${user.id}`, 10, 900))) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  if (!(await checkPassword(String(data.get("password") ?? ""), user.passwordHash))) return { error: "The password is not correct." };
  const db = await getDb();
  await db.update(twoStep).set({ secret: newSecret(), confirmedAt: null, lastStep: 0, spare: [] }).where(eq(twoStep.userId, user.id));
  await db.update(sessions).set({ twoStepAt: null }).where(eq(sessions.userId, user.id));
  redirect("/two-step");
}
