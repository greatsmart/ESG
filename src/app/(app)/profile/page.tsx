import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { changePassword, deleteAccount, saveProfile } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { ProfileFields } from "@/components/profile-fields";
import { Reminders } from "@/components/reminders";
import { getDb } from "@/db";
import { badges } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BADGES } from "@/lib/constants";
import { today } from "@/lib/dates";
import { publicKey } from "@/lib/push";
import { levelFor, liveStreak } from "@/lib/rules";

export const metadata: Metadata = { title: "Profile" };

export default async function Page({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser();
  const { saved } = await searchParams;
  const earned = new Set((await (await getDb()).select().from(badges).where(eq(badges.userId, user.id))).map((b) => b.key));
  const facts = [["Level", levelFor(user.xp).level], ["Points", user.xp], ["Current streak", liveStreak(user, today())], ["Best streak", user.bestStreak], ["Days studied", user.studyDays], ["Rest days", user.restDays]];
  return (
    <div className="max-w-3xl space-y-12">
      <section>
        <h1>{user.name}</h1>
        <dl className="mt-5 grid grid-cols-3 gap-y-5 border-y border-line py-5 sm:grid-cols-6">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="hint">{k}</dt><dd className="font-display text-2xl text-navy">{v}</dd></div>)}</dl>
      </section>
      <section>
        <h2>Badges</h2>
        <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">{Object.entries(BADGES).map(([key, b]) => (
          <li key={key} className="flex items-center gap-3 border-b border-line py-3"><span aria-hidden className={`size-6 shrink-0 rounded-full border-2 ${earned.has(key) ? "border-gold bg-gold" : "border-line"}`} /><span><strong className="text-navy">{b.name}</strong><span className="hint block">{earned.has(key) ? "Earned" : b.how}</span></span></li>
        ))}</ul>
      </section>
      <section>
        <h2 className="mb-4">Your details</h2>
        {saved && <p role="status" className="mb-4 rounded-md bg-passbg px-3.5 py-2.5 text-pass">Changes saved.</p>}
        <ActionForm action={saveProfile}>
          <ProfileFields name={user.name} track={user.track} subjects={user.subjects} examDate={user.examDate} course={user.course} />
          <label className="flex items-center gap-2.5"><input type="checkbox" name="onLeaderboard" className="size-5 accent-navy" defaultChecked={user.onLeaderboard} />Show me on the weekly table</label>
          <Submit>Save changes</Submit>
        </ActionForm>
      </section>
      <Reminders publicKey={await publicKey()} always />
      <section className="max-w-md">
        <h2 className="mb-4">Change password</h2>
        <ActionForm action={changePassword}>
          <label className="block"><span className="label">Current password</span><input className="field" type="password" name="current" autoComplete="current-password" required /></label>
          <label className="block"><span className="label">New password</span><input className="field" type="password" name="next" autoComplete="new-password" minLength={8} required /></label>
          <Submit className="btn-line">Change password</Submit>
        </ActionForm>
      </section>
      <details className="max-w-md"><summary className="min-h-11 py-2 text-fail hover:underline">Delete your account</summary>
        <ActionForm action={deleteAccount} className="mt-3 space-y-4">
          <p>This removes your account, progress, chats, sets and decks for good. Posts and library uploads stay, without your name.</p>
          <label className="block"><span className="label">Password</span><input className="field" type="password" name="password" autoComplete="current-password" required /></label>
          <Submit className="btn-line text-fail" busy="Deleting">Delete my account</Submit>
        </ActionForm>
      </details>
    </div>
  );
}
