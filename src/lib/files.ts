import "server-only";
import { and, asc, eq, lt, sql } from "drizzle-orm";
import sharp from "sharp";
import { getDb } from "@/db";
import { fileChunks, files } from "@/db/schema";
import { CHUNK_BYTES, MAX_FILE_BYTES } from "./constants";

const startsWith = (bytes: Uint8Array, signature: number[], at = 0) =>
  signature.every((byte, i) => bytes[at + i] === byte);

/** Goes by what the file holds, not by the name or type the browser sent. */
export function sniff(bytes: Uint8Array): string | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return "application/pdf";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

/** Draws a picture again, which leaves out where and when it was taken and anything hidden in the file. */
export async function redraw(bytes: Uint8Array, mime: string) {
  const picture = sharp(bytes, { limitInputPixels: 60_000_000, failOn: "error" }).rotate();
  const drawn = mime === "image/png" ? picture.png() : mime === "image/webp" ? picture.webp({ quality: 88 }) : picture.jpeg({ quality: 88 });
  return new Uint8Array(await drawn.toBuffer());
}

/** Files share the database with everything else, so filling it would stop the whole site. */
export async function hasRoomFor(size: number) {
  const db = await getDb();
  const dayAgo = new Date(Date.now() - 86_400_000);
  await db.delete(files).where(and(eq(files.complete, false), lt(files.createdAt, dayAgo)));
  const [used] = await db.select({ bytes: sql<string>`coalesce(sum(${files.size}), 0)` }).from(files);
  const limit = (Number(process.env.UPLOAD_LIMIT_MB) || 200) * 1024 * 1024;
  return Number(used!.bytes) + size <= limit;
}

export async function saveFile(ownerId: string, name: string, mime: string, bytes: Uint8Array) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [file] = await tx.insert(files)
      .values({ ownerId, name, mime, size: bytes.length, complete: true }).returning({ id: files.id });
    for (let idx = 0; idx * CHUNK_BYTES < bytes.length; idx++) {
      await tx.insert(fileChunks).values({
        fileId: file!.id, idx, data: bytes.slice(idx * CHUNK_BYTES, (idx + 1) * CHUNK_BYTES),
      });
    }
    return file!.id;
  });
}

/** Reads one piece at a time so a large file never sits in memory whole. */
export async function* readFile(id: string) {
  const db = await getDb();
  const pieces = await db.select({ idx: fileChunks.idx }).from(fileChunks)
    .where(eq(fileChunks.fileId, id)).orderBy(asc(fileChunks.idx));
  for (const { idx } of pieces) yield await readChunk(id, idx);
}

async function readChunk(id: string, idx: number) {
  const db = await getDb();
  const [row] = await db.select({ data: fileChunks.data }).from(fileChunks)
    .where(and(eq(fileChunks.fileId, id), eq(fileChunks.idx, idx)));
  return row!.data;
}

async function wholeFile(id: string) {
  const parts: Uint8Array[] = [];
  for await (const part of readFile(id)) parts.push(part);
  return Buffer.concat(parts);
}

export const fileBase64 = async (id: string) => (await wholeFile(id)).toString("base64");

/** Ends an upload: pictures are drawn again first. Returns false, and drops the file, when a picture is broken. */
export async function completeFile(id: string, mime: string) {
  const db = await getDb();
  if (!mime.startsWith("image/")) {
    await db.update(files).set({ complete: true }).where(eq(files.id, id));
    return true;
  }
  const drawn = await redraw(await wholeFile(id), mime).catch(() => null);
  if (!drawn || drawn.length > 2 * MAX_FILE_BYTES) {
    await db.delete(files).where(eq(files.id, id));
    return false;
  }
  await db.transaction(async (tx) => {
    const [open] = await tx.select({ id: files.id }).from(files).where(and(eq(files.id, id), eq(files.complete, false))).for("update");
    if (!open) return;
    await tx.delete(fileChunks).where(eq(fileChunks.fileId, id));
    for (let idx = 0; idx * CHUNK_BYTES < drawn.length; idx++) {
      await tx.insert(fileChunks).values({ fileId: id, idx, data: drawn.slice(idx * CHUNK_BYTES, (idx + 1) * CHUNK_BYTES) });
    }
    await tx.update(files).set({ complete: true, size: drawn.length }).where(eq(files.id, id));
  });
  return true;
}
