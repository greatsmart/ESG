/**
 * Puts a backup into an empty copy of the database:
 *   DATABASE_URL=... BACKUP_WORDS="..." npx tsx scripts/restore.ts esg-backup-2027-01-02.esgbackup
 * It refuses a database that already has members, unless REPLACE=yes is set, which deletes everything there first.
 */
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { LEFT_OUT, open, TABLES } from "../src/lib/backup";

async function main() {
  const [path] = process.argv.slice(2);
  const { DATABASE_URL: url, BACKUP_WORDS: words, REPLACE } = process.env;
  if (!path || !url || !words) throw new Error("Give the backup file, DATABASE_URL and BACKUP_WORDS.");
  const lines = (await open(await readFile(path), words)).map((line) => JSON.parse(line) as [string, Record<string, unknown> | number]);
  const last = lines.pop();
  if (last?.[0] !== "end" || last[1] !== lines.length) throw new Error("The backup is not complete.");
  const db = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  try {
    const [found] = await db`select count(*)::int as n from esg.users`;
    if (found!.n && REPLACE !== "yes") throw new Error(`This database already has ${found!.n} members. Nothing was changed.`);
    // All or nothing: a fault halfway leaves the database as it was.
    await db.begin(async (tx) => {
      await tx.unsafe(`truncate ${[...TABLES, ...LEFT_OUT].map((t) => `esg.${t}`).join(", ")}`);
      const invited: [string, string][] = [];
      for (const table of TABLES) {
        const rows = lines.filter(([t]) => t === table).map(([, row]) => row as Record<string, unknown>);
        // Members can point to members who come later, so that link is added at the end.
        if (table === "users") for (const row of rows) if (row.invited_by) { invited.push([String(row.id), String(row.invited_by)]); row.invited_by = null; }
        const size = table === "file_chunks" ? 1 : 200;
        for (let i = 0; i < rows.length; i += size) {
          await tx.unsafe(`insert into esg.${table} select * from jsonb_populate_recordset(null::esg.${table}, $1::text::jsonb)`, [JSON.stringify(rows.slice(i, i + size))]);
        }
        const [now] = await tx.unsafe(`select count(*)::int as n from esg.${table}`);
        if (now!.n !== rows.length) throw new Error(`${table}: expected ${rows.length} rows, found ${now!.n}.`);
        console.log(`${table}: ${rows.length}`);
      }
      for (const [id, by] of invited) await tx`update esg.users set invited_by = ${by} where id = ${id}`;
    });
    console.log("Restored.");
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  console.error((error as Error).message);
  process.exit(1);
});
