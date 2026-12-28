import type { Metadata } from "next";
import { addMaterial } from "@/app/actions/community";
import { FileField } from "@/components/file-field";
import { ActionForm, Submit } from "@/components/form";
import { PageHead } from "@/components/head";
import { SubjectField } from "@/components/pick";
import { isStaff, requireUser } from "@/lib/auth";
import { MATERIAL_KINDS, TRACKS } from "@/lib/constants";

export const metadata: Metadata = { title: "Add a material" };

export default async function Page() {
  const user = await requireUser();
  return (
    <div className="max-w-2xl">
      <PageHead title="Add a material">{isStaff(user) ? "Your upload appears in the library straight away." : "A moderator checks each upload before it appears. You earn 30 points when it is accepted."}</PageHead>
      <ActionForm action={addMaterial}>
        <label className="block"><span className="label">Title</span><input className="field" name="title" required minLength={5} maxLength={140} placeholder="Such as Physics objective questions, 2023" /></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block"><span className="label">Type</span><select className="field" name="kind">{Object.entries(MATERIAL_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <SubjectField first={user.subjects} />
          <label className="block"><span className="label">For</span><select className="field" name="track" defaultValue={user.track}>{Object.entries(TRACKS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="block"><span className="label">Year, if it has one</span><input className="field" name="year" type="number" min={1950} max={2100} inputMode="numeric" /></label>
        </div>
        <FileField />
        <label className="block"><span className="label">Or a link</span><input className="field" type="url" name="linkUrl" placeholder="https://" maxLength={1000} /></label>
        <label className="block"><span className="label">Description</span><textarea className="field" name="description" rows={3} maxLength={1000} placeholder="What it covers, and which pages matter most" /></label>
        <p className="hint">Share only what you are allowed to share. Do not upload a live exam paper.</p>
        <Submit busy="Adding">Add to the library</Submit>
      </ActionForm>
    </div>
  );
}
