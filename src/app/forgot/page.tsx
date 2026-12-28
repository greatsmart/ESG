import type { Metadata } from "next";
import Link from "next/link";
import { Gate } from "@/components/gate";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = { title: "Forgot your password" };

export default function Page() {
  return (
    <Gate title="Forgot your password?">
      <div className="space-y-4">
        <p>Message an admin in the WhatsApp group with the email you signed up with. They will send you a private link to set a new password. The link works once and lasts 24 hours.</p>
        <a className="btn btn-main" href={SITE.whatsapp} target="_blank" rel="noopener">Open the WhatsApp group</a>
        <p><Link className="link" href="/login">Back to sign in</Link></p>
      </div>
    </Gate>
  );
}
