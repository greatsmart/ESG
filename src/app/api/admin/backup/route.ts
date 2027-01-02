import { Readable } from "node:stream";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { checkPassword, currentUser } from "@/lib/auth";
import { seal, TABLES } from "@/lib/backup";
import { today } from "@/lib/dates";
import { fail } from "@/lib/http";
import { allow } from "@/lib/limits";

export const maxDuration = 300;
const AT_ONCE: Record<string, number> = { file_chunks: 2 };

/** Every row, read as it stood at one moment. */
async function* everything() {
  const db = await getDb();
  const queue: string[] = [];
  let wake = () => {};
  let room = () => {};
  let ended = false;
  let failed: unknown;
  let stopped = false;
  // The rows are handed over one page at a time, while the transaction stays open.
  const work = db.transaction(async (tx) => {
    let total = 0;
    for (const table of TABLES) {
      const name = sql.identifier(table);
      await tx.execute(sql`declare pages no scroll cursor for select to_jsonb(t)::text as row from esg.${name} t`);
      for (;;) {
        const rows = [...(await tx.execute(sql`fetch ${sql.raw(String(AT_ONCE[table] ?? 500))} from pages`))] as { row: string }[];
        for (const { row } of rows) queue.push(`["${table}",${row}]\n`);
        total += rows.length;
        wake();
        if (!rows.length) break;
        if (queue.length) await new Promise<void>((resolve) => { room = resolve; });
        // The download was cancelled, so let go of the database.
        if (stopped) throw new Error("Backup cancelled");
      }
      await tx.execute(sql`close pages`);
    }
    queue.push(`["end",${total}]\n`);
  }, { isolationLevel: "repeatable read", accessMode: "read only" })
    .catch((error) => { failed = error; }).finally(() => { ended = true; wake(); });
  try {
    for (;;) {
      if (queue.length) { yield queue.shift()!; continue; }
      if (ended) break;
      await new Promise<void>((resolve) => { wake = resolve; room(); });
    }
  } finally {
    stopped = true;
    room();
  }
  await work;
  if (failed) throw failed;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || new URL(origin).host !== host) return fail("This request came from another site.", 403);
  const user = await currentUser();
  if (user?.role !== "admin") return fail("This page is not available.", 404);
  const form = await request.formData();
  const words = String(form.get("words") ?? "").trim();
  if (!(await allow(`password:${user.id}`, 10, 900))) return fail("Too many attempts. Wait 15 minutes, then try again.", 429);
  if (!(await checkPassword(String(form.get("password") ?? ""), user.passwordHash))) return fail("The password is not correct.", 403);
  if (words.length < 16) return fail("Use backup words of at least 16 characters.");
  const file = await seal(everything(), words);
  const db = await getDb();
  file.once("end", () => {
    const value = new Date().toISOString();
    void db.insert(settings).values({ key: "last_backup", value }).onConflictDoUpdate({ target: settings.key, set: { value } }).catch(console.error);
  });
  return new Response(Readable.toWeb(file) as ReadableStream, {
    headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="esg-backup-${today()}.esgbackup"`, "Cache-Control": "no-store" },
  });
}
