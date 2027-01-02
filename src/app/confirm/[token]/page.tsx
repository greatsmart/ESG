import type { Metadata } from "next";
import { confirmEmail } from "@/app/actions/account";
import { ActionForm, Submit } from "@/components/form";
import { Gate } from "@/components/gate";

export const metadata: Metadata = { title: "Confirm your email", referrer: "no-referrer", robots: { index: false } };

// A button, because some mail programs open every link on their own.
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Gate title="Confirm your email">
      <ActionForm action={confirmEmail.bind(null, (await params).token)}><Submit busy="Confirming">Yes, this is my email</Submit></ActionForm>
    </Gate>
  );
}
