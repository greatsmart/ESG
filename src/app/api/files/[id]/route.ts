import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { fileChunks, files, materials } from "@/db/schema";
import { currentUser, isStaff } from "@/lib/auth";
import { CHUNK_BYTES } from "@/lib/constants";
import { readFile, sniff } from "@/lib/files";
import { fail } from "@/lib/http";
import { isId } from "@/lib/ids";

type Context = { params: Promise<{ id: string }> };

/** Receives one piece of a file. A cross-site page cannot send this: PUT needs CORS approval. */
export async function PUT(request: Request, { params }: Context) {
  const user = await currentUser();
  if (!user) return fail("Sign in to continue.", 401);
  const { id } = await params;
  const idx = Number(new URL(request.url).searchParams.get("idx"));
  const db = await getDb();
  const [file] = isId(id) ? await db.select().from(files).where(and(eq(files.id, id), eq(files.ownerId, user.id))) : [];
  if (!file || file.complete) return fail("This upload is not available.", 404);
  const pieces = Math.ceil(file.size / CHUNK_BYTES);
  if (!Number.isInteger(idx) || idx < 0 || idx >= pieces) return fail("This piece does not belong to the file.");
  const expected = idx === pieces - 1 ? file.size - idx * CHUNK_BYTES : CHUNK_BYTES;
  if (Number(request.headers.get("content-length")) > expected) return fail("This piece has the wrong size.", 413);
  const data = new Uint8Array(await request.arrayBuffer());
  if (data.length !== expected) return fail("This piece has the wrong size.");
  if (idx === 0) {
    const mime = sniff(data);
    if (!mime) return fail("This file is not a real PDF, JPG, PNG or WebP. Choose another one.");
    if (mime !== file.mime) await db.update(files).set({ mime }).where(eq(files.id, id));
  }
  await db.insert(fileChunks).values({ fileId: id, idx, data })
    .onConflictDoUpdate({ target: [fileChunks.fileId, fileChunks.idx], set: { data } });
  const [stored] = await db.select({ n: sql<number>`count(*)::int` }).from(fileChunks).where(eq(fileChunks.fileId, id));
  const complete = stored!.n === pieces;
  if (complete) await db.update(files).set({ complete }).where(eq(files.id, id));
  return Response.json({ complete });
}

export async function GET(request: Request, { params }: Context) {
  const user = await currentUser();
  if (!user) return fail("Sign in to open this file.", 401);
  const { id } = await params;
  const db = await getDb();
  const [file] = isId(id) ? await db.select().from(files).where(and(eq(files.id, id), eq(files.complete, true))) : [];
  if (!file) return fail("This file is not available.", 404);
  if (file.ownerId !== user.id && !isStaff(user)) {
    const [shared] = await db.select({ id: materials.id }).from(materials)
      .where(and(eq(materials.fileId, id), eq(materials.status, "approved")));
    if (!shared) return fail("This file is not available.", 404);
  }
  const download = new URL(request.url).searchParams.has("download");
  const source = readFile(id);
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await source.next();
      if (done) controller.close();
      else controller.enqueue(value);
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(file.size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
