import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { PlayedField } from "@/components/played-field";
import { SignUpForm } from "@/components/signup-form";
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
      <SignUpForm>
        {inviter && <input type="hidden" name="invite" value={i} />}
        <PlayedField />
      </SignUpForm>
      <p className="mt-6">Already a member? <Link className="link" href="/login">Sign in</Link></p>
    </Gate>
  );
}
