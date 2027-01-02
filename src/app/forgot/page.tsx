import type { Metadata } from "next";
import Link from "next/link";
import { askReset } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { Gate } from "@/components/gate";
import { SITE } from "@/lib/constants";
import { mailOn } from "@/lib/mail";

export const metadata: Metadata = { title: "Forgot your password" };

// Email can be switched on without a new build.
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <Gate title="Forgot your password?">
      {mailOn() && (
        <ActionForm action={askReset} className="mb-8 space-y-5">
          <label className="block"><span className="label">Email you signed up with</span><input className="field" type="email" name="email" autoComplete="email" required /></label>
          <Submit busy="Sending">Send me a link</Submit>
        </ActionForm>
      )}
      <div className="space-y-4">
        <p>{mailOn() && "No email after ten minutes? "}Message an admin in the WhatsApp group with the email you signed up with. They will send you a private link to set a new password. The link works once and lasts 24 hours.</p>
        <a className={`btn ${mailOn() ? "btn-line" : "btn-main"}`} href={SITE.whatsapp} target="_blank" rel="noopener">Open the WhatsApp group</a>
        <p><Link className="link" href="/login">Back to sign in</Link></p>
      </div>
    </Gate>
  );
}
