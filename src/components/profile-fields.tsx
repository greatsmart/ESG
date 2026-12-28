import { STUDENT_TRACKS, SUBJECTS, TRACKS } from "@/lib/constants";

export function ProfileFields({ name = "", track = "", subjects = [], examDate = "" }: {
  name?: string; track?: string; subjects?: string[]; examDate?: string | null;
}) {
  return (
    <>
      <label className="block"><span className="label">Name</span>
        <input className="field" name="name" autoComplete="name" required minLength={2} maxLength={50} defaultValue={name} />
        <span className="hint">Other members see this name.</span>
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className="label">Preparing for</span>
          <select className="field" name="track" required defaultValue={track}>
            <option value="" disabled>Choose one</option>
            {STUDENT_TRACKS.map((t) => <option key={t} value={t}>{TRACKS[t]}</option>)}
          </select>
        </label>
        <label className="block"><span className="label">Exam date, if you know it</span>
          <input className="field" type="date" name="examDate" defaultValue={examDate ?? ""} />
        </label>
      </div>
      <fieldset>
        <legend className="label">Your subjects</legend>
        <div className="flex flex-wrap gap-2">
          {SUBJECTS.map((s) => (
            <label key={s} className="flex min-h-10 cursor-pointer items-center rounded-md border border-navy/35 bg-white px-3 has-checked:border-navy has-checked:bg-navy has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-gold">
              <input type="checkbox" name="subjects" value={s} defaultChecked={subjects.includes(s)} className="sr-only" />{s}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
