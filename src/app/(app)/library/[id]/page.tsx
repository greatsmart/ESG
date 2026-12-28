import { eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { judgeMaterial, removeMaterial } from "@/app/actions/community";
import { AiButton, AiOff } from "@/components/ai-button";
import { PageHead } from "@/components/head";
import { Report } from "@/components/report";
import { StudyGuide } from "@/components/study-guide";
import { getDb } from "@/db";
import { files, materials, users } from "@/db/schema";
import { findMaterial } from "@/lib/access";
import { aiReady } from "@/lib/ai";
import { isStaff, requireUser } from "@/lib/auth";
import { MATERIAL_KINDS, TRACKS, type MaterialKind, type Track } from "@/lib/constants";
import { showDate } from "@/lib/dates";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const item = await findMaterial(user, (await params).id);
  if (!item) notFound();
  const db = await getDb();
  const [[file], [owner]] = await Promise.all([
    item.fileId ? db.select().from(files).where(eq(files.id, item.fileId)) : [],
    item.uploaderId ? db.select({ name: users.name }).from(users).where(eq(users.id, item.uploaderId)) : [],
    db.update(materials).set({ opens: sql`${materials.opens} + 1` }).where(eq(materials.id, item.id)),
  ]);
  const src = file && `/api/files/${file.id}`;
  return (
    <>
      <PageHead title={item.title}>
        <p className="flex flex-wrap gap-2">
          <span className="tag bg-white">{MATERIAL_KINDS[item.kind as MaterialKind]}</span><span className="tag bg-white">{item.subject}</span>
          <span className="tag bg-white">{TRACKS[item.track as Track]}</span>{item.year && <span className="tag bg-white">{item.year}</span>}
        </p>
        <p className="hint mt-2">Shared by {owner?.name ?? "a former member"} on {showDate(item.createdAt)}. Opened {item.opens + 1} {item.opens === 0 ? "time" : "times"}.</p>
      </PageHead>
      {item.status !== "approved" && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-md bg-foil/45 px-4 py-3">
          <p className="flex-1">{item.status === "pending" ? "This is waiting for a moderator. Only you and moderators can see it." : "A moderator did not accept this material. Only you and moderators can see it."}</p>
          {isStaff(user) && <form action={judgeMaterial} className="flex gap-2"><input type="hidden" name="id" value={item.id} /><button className="btn btn-main" name="verdict" value="approved">Approve</button><button className="btn btn-line" name="verdict" value="rejected">Reject</button></form>}
        </div>
      )}
      {item.description && <p className="mb-6 max-w-[65ch] whitespace-pre-line">{item.description}</p>}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-5">
          {src && (file.mime === "application/pdf"
            ? <iframe src={src} title={item.title} className="hidden h-[75vh] w-full rounded-lg border border-line bg-white md:block" />
            // eslint-disable-next-line @next/next/no-img-element -- the file is private, so the image optimiser cannot fetch it
            : <img src={src} alt={item.title} className="w-full rounded-lg border border-line" />)}
          <div className="flex flex-wrap gap-3">
            {src && <><a className="btn btn-main" href={src} target="_blank">Open</a><a className="btn btn-line" href={`${src}?download`}>Download, {(file.size / 1_048_576).toFixed(1)} MB</a></>}
            {item.linkUrl && <a className="btn btn-main" href={item.linkUrl} target="_blank" rel="noopener noreferrer nofollow">Open {new URL(item.linkUrl).hostname}</a>}
          </div>
          <div className="flex flex-wrap items-start gap-6">
            <Report type="material" id={item.id} />
            {(item.uploaderId === user.id || isStaff(user)) && (
              <details className="text-[0.95rem]"><summary className="inline-flex min-h-9 items-center text-fail hover:underline">Delete</summary>
                <form action={removeMaterial} className="mt-2"><input type="hidden" name="id" value={item.id} /><button className="btn btn-line text-fail">Delete this material for everyone</button></form>
              </details>
            )}
          </div>
        </div>
        {src && (
          <aside className="panel space-y-5 self-start">
            <h2>Study this with AI</h2>
            {aiReady() ? <>
              <StudyGuide materialId={item.id} saved={item.aiSummary} />
              <AiButton url="/api/ai/quiz" body={{ materialId: item.id, count: 10 }} label="Make a practice set" busy="Writing questions" goTo="/practice?made=:id" />
              <AiButton url="/api/ai/deck" body={{ materialId: item.id }} label="Make flashcards" busy="Writing cards" goTo="/flashcards/:id" />
            </> : <AiOff />}
          </aside>
        )}
      </div>
    </>
  );
}
