import { SUBJECTS } from "@/lib/constants";

export function SubjectField({ value = "", first = [] }: { value?: string; first?: string[] }) {
  const rest = SUBJECTS.filter((s) => !first.includes(s));
  return (
    <label className="block"><span className="label">Subject</span>
      <select className="field" name="subject" required defaultValue={value || first[0] || ""}>
        <option value="" disabled>Choose one</option>
        {[...first, ...rest].map((s) => <option key={s}>{s}</option>)}
      </select>
    </label>
  );
}
