import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { newApp } from "@/app/actions/two-step";
import { ActionForm, Submit } from "@/components/form";
import { PageHead } from "@/components/head";
import { TwoStepForm } from "@/components/two-step-form";
import { getDb } from "@/db";
import { twoStep } from "@/db/schema";
import { isStaff, requireUser } from "@/lib/auth";
import { keyAddress, newSecret } from "@/lib/totp";

export const metadata: Metadata = { title: "Two-step code" };

export default async function Page() {
  const user = await requireUser();
  if (user.staffRole === "member") redirect("/home");
  const db = await getDb();
  await db.insert(twoStep).values({ userId: user.id, secret: newSecret() }).onConflictDoNothing();
  const [row] = await db.select().from(twoStep).where(eq(twoStep.userId, user.id));
  const first = !row!.confirmedAt;
  const link = keyAddress(row!.secret, user.email);
  return (
    <div className="max-w-xl space-y-8">
      <PageHead title={first ? "Protect your account" : "Two-step code"}>
        {first ? "Moderators and admins need a code from their phone, so a stolen password alone can’t open the admin pages. You set this up once." : "Enter a code to open the admin pages on this device for a week."}
      </PageHead>
      {first && (
        <ol className="list-decimal space-y-5 pl-5">
          <li>Install an authenticator app, such as Google Authenticator, if you don’t have one.</li>
          <li>Scan this with the app. On this phone, <a className="link" href={link}>open it in your app</a> instead.
            <div className="mt-3 w-52 rounded-xl border-2 border-line bg-white p-2" role="img" aria-label="Code to scan" dangerouslySetInnerHTML={{ __html: renderSVG(link, { border: 1 }) }} />
            <details className="mt-2"><summary className="link py-2">Type it in by hand</summary><p className="font-mono [overflow-wrap:anywhere]">{row!.secret.match(/.{4}/g)!.join(" ")}</p></details>
          </li>
          <li>Enter the code it shows.</li>
        </ol>
      )}
      <TwoStepForm first={first} />
      {!first && !isStaff(user) && <p className="hint">{user.staffRole === "moderator" ? "Lost your phone and your spare codes? Ask an admin to remove you as a moderator and add you again." : "Lost your phone? Use one of the spare codes you saved."}</p>}
      {!first && isStaff(user) && (
        <details><summary className="link py-2">Move to a new phone</summary>
          <ActionForm action={newApp} className="mt-3 max-w-md space-y-4">
            <p>This cancels the old app and spare codes, and you set up again.</p>
            <label className="block"><span className="label">Password</span><input className="field" type="password" name="password" autoComplete="current-password" required /></label>
            <Submit className="btn-line" busy="Starting">Start again</Submit>
          </ActionForm>
        </details>
      )}
    </div>
  );
}
