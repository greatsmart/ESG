import type { Metadata } from "next";
import { claimAdmin } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { PageHead } from "@/components/head";

export const metadata: Metadata = { title: "Become the admin", robots: { index: false } };

export default function Page() {
  return (
    <div className="max-w-md">
      <PageHead title="Become the admin">Enter the ADMIN_SETUP_CODE from the site’s settings.</PageHead>
      <ActionForm action={claimAdmin}>
        <label className="block"><span className="label">Setup code</span><input className="field" type="password" name="code" autoComplete="off" required /></label>
        <Submit busy="Checking">Continue</Submit>
      </ActionForm>
    </div>
  );
}
