import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { Gate } from "@/components/gate";
import { ProfileFields } from "@/components/profile-fields";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create your account" };

export default async function Page() {
  if (await currentUser()) redirect("/home");
  return (
    <Gate title="Create your account" wide>
      <ActionForm action={signUp}>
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
