import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { Gate } from "@/components/gate";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page() {
  if (await currentUser()) redirect("/home");
  return (
    <Gate title="Sign in">
      <ActionForm action={signIn}>
        <label className="block"><span className="label">Email</span><input className="field" type="email" name="email" autoComplete="email" required /></label>
        <label className="block"><span className="label">Password</span><input className="field" type="password" name="password" autoComplete="current-password" required /></label>
        <Submit busy="Signing in">Sign in</Submit>
      </ActionForm>
      <p className="mt-6">New here? <Link className="link" href="/signup">Create an account</Link></p>
      <p className="mt-2"><Link className="link" href="/forgot">Forgot your password?</Link></p>
    </Gate>
  );
}
