import type { Metadata } from "next";
import { resetPassword } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { Gate } from "@/components/gate";

export const metadata: Metadata = { title: "Set a new password", referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <Gate title="Set a new password">
      <ActionForm action={resetPassword.bind(null, token)}>
        <label className="block"><span className="label">New password</span><input className="field" type="password" name="next" autoComplete="new-password" minLength={10} required /><span className="hint">At least 10 characters. Three or four random words work well.</span></label>
        <Submit>Save password</Submit>
      </ActionForm>
    </Gate>
  );
}
