import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { AiForm, AiOff } from "@/components/ai-button";
import { PageHead } from "@/components/head";
import { Task } from "@/components/task";
import { getDb } from "@/db";
import { plans } from "@/db/schema";
import { aiReady } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { showDate, today } from "@/lib/dates";

export const metadata: Metadata = { title: "Study plan" };

export default async function Page() {
  const user = await requireUser();
  const [plan] = await (await getDb()).select().from(plans).where(eq(plans.userId, user.id));
  const upcoming = user.examDate && user.examDate > today();
  const total = plan?.data.weeks.reduce((n, w) => n + w.tasks.length, 0) ?? 0;
  const firstOpen = plan?.data.weeks.findIndex((w, i) => w.tasks.some((_, j) => !plan.done.includes(`${i}.${j}`))) ?? 0;
  const form = aiReady() ? (
    <AiForm url="/api/ai/plan" label={plan ? "Replace my plan" : "Write my plan"} busy="Writing your plan">
      <p>{upcoming ? `For your exam on ${showDate(user.examDate!)}.` : <>You have no exam date set, so this covers six weeks. <Link className="link" href="/profile">Set a date</Link></>}</p>
      <label className="block"><span className="label">Hours you can study each week</span><input className="field" type="number" name="hours" min={1} max={60} defaultValue={8} required inputMode="numeric" /></label>
      <label className="block"><span className="label">Anything it should know</span><textarea className="field" name="note" rows={3} maxLength={600} placeholder="Such as I work on Saturdays, and organic chemistry worries me most" /></label>
    </AiForm>
  ) : <AiOff />;
  return (
    <>
      <PageHead title="Study plan">{plan ? plan.data.overview : "Get a week-by-week plan built around your exam date, your subjects and the topics you miss most."}</PageHead>
      {!plan ? <div className="panel max-w-xl">{form}</div> : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <ol className="space-y-4">{plan.data.weeks.map((week, i) => {
            const done = week.tasks.filter((_, j) => plan.done.includes(`${i}.${j}`)).length;
            return (
              <li key={i}><details className="panel" open={i === (firstOpen === -1 ? 0 : firstOpen)}>
                <summary><span className="font-display text-xl text-navy">{week.title}</span> <span className="hint">{done} of {week.tasks.length} done</span><span className="mt-1 block">{week.focus}</span></summary>
                <div className="rows mt-3 border-t border-line">{week.tasks.map((t, j) => <Task key={j} id={`${i}.${j}`} done={plan.done.includes(`${i}.${j}`)} {...t} />)}</div>
              </details></li>
            );
          })}</ol>
          <aside className="space-y-6 self-start">
            <div><h2>{plan.done.length} of {total} tasks done</h2><p className="hint mt-1">Made on {showDate(plan.createdAt)}</p></div>
            <details><summary className="link py-2">Make a new plan</summary><div className="panel mt-3">{form}</div></details>
          </aside>
        </div>
      )}
    </>
  );
}
