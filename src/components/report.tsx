import { report } from "@/app/actions/community";
import { ActionForm, Submit } from "./form";

export function Report({ type, id }: { type: "post" | "reply" | "material" | "deck"; id: string }) {
  return (
    <details className="text-[0.95rem]">
      <summary className="inline-flex min-h-9 items-center text-soft hover:underline">Report</summary>
      <ActionForm action={report.bind(null, type, id)} className="mt-2 space-y-2">
        <label className="block"><span className="label">What is wrong?</span><input className="field" name="reason" required maxLength={500} /></label>
        <Submit className="btn-line" busy="Sending">Send report</Submit>
      </ActionForm>
    </details>
  );
}
