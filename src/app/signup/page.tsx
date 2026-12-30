import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { Gate } from "@/components/gate";
import { PlayedField } from "@/components/played-field";
import { ProfileFields } from "@/components/profile-fields";
import { currentUser } from "@/lib/auth";
import { inviterFor } from "@/lib/invites";

export const metadata: Metadata = { title: "Create your account", alternates: { canonical: "/signup" } };

export default async function Page({ searchParams }: { searchParams: Promise<{ i?: string }> }) {
  if (await currentUser()) redirect("/home");
  const { i } = await searchParams;
  const inviter = await inviterFor(i);
  return (
    <Gate title="Create your account" wide>
      {inviter && <p className="mb-5 rounded-xl bg-foil px-4 py-3 text-deep">{inviter.name.split(" ")[0]} invited you. Finish one study day and you both get an extra rest day.</p>}
      <ActionForm action={signUp}>
        {inviter && <input type="hidden" name="invite" value={i} />}
        <PlayedField />
        <ProfileFields />
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block"><span className="label">Email</span><input className="field" type="email" name="email" autoComplete="email" required /></label>
          <label className="block"><span className="label">Password</span><input className="field" type="password" name="password" autoComplete="new-password" minLength={8} required /><span className="hint">At least 8 characters.</span></label>
        </div>
        <Submit busy="Creating your account">Create account</Submit>
      </ActionForm>
      <p className="mt-6">Already a member? <Link className="link" href="/login">Sign in</Link></p>
    </Gate>
  );
}
