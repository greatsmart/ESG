import type { Metadata } from "next";
import { addPost } from "@/app/actions/community";
import { ActionForm, Submit } from "@/components/form";
import { PageHead } from "@/components/head";
import { SubjectField } from "@/components/pick";
import { aiReady } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { POST_KINDS } from "@/lib/constants";

export const metadata: Metadata = { title: "New post" };

export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const user = await requireUser();
  const { kind = "question" } = await searchParams;
  return (
    <div className="max-w-2xl">
      <PageHead title="New post" />
      <ActionForm action={addPost}>
        <fieldset><legend className="label">What is it?</legend>
          <div className="flex flex-wrap gap-2">{Object.entries(POST_KINDS).map(([k, v]) => (
            <label key={k} className="flex min-h-11 cursor-pointer items-center rounded-md border border-navy/35 bg-white px-4 has-checked:border-navy has-checked:bg-navy has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-gold"><input className="sr-only" type="radio" name="kind" value={k} defaultChecked={k === (kind in POST_KINDS ? kind : "question")} />{v}</label>
          ))}</div>
        </fieldset>
        <SubjectField first={user.subjects} />
        <label className="block"><span className="label">Title</span><input className="field" name="title" required minLength={8} maxLength={140} placeholder="Such as Why is the discriminant negative here?" /></label>
        <label className="block"><span className="label">Details</span><textarea className="field" name="body" rows={8} required minLength={10} maxLength={8000} placeholder="Write the full question, then what you have tried" /><span className="hint">For mathematics, put it between dollar signs: $x^2 + 3x$</span></label>
        {aiReady() && <label className="flex items-center gap-2.5"><input type="checkbox" name="askAi" className="size-5 accent-navy" defaultChecked />If it is a question, get an answer from Navon, our AI, while I wait for members</label>}
        <Submit busy="Posting">Post</Submit>
      </ActionForm>
    </div>
  );
}
