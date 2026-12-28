import { getDb } from "@/db";
import { files } from "@/db/schema";
import { hasRoomFor } from "@/lib/files";
import { FILE_TYPES, MAX_FILE_BYTES } from "@/lib/constants";
import { fail, signedPost, text } from "@/lib/http";
import { allow } from "@/lib/limits";

/** Opens an upload. The pieces follow, one PUT each, at /api/files/[id]. */
export const POST = signedPost(async (user, body) => {
  const name = text(body.name, 200) || "file";
  const size = Number(body.size);
  if (typeof body.mime !== "string" || !FILE_TYPES.includes(body.mime)) return fail("Choose a PDF, JPG, PNG or WebP file.");
  if (!Number.isInteger(size) || size < 1 || size > MAX_FILE_BYTES) return fail("Choose a file of at most 15 MB.");
  if (!(await allow(`file:${user.id}`, 25, 86_400))) return fail("You have uploaded 25 files today. Continue tomorrow.", 429);
  if (!(await hasRoomFor(size))) return fail("The library has no space left for files. Add a link to the file instead, and tell an admin.", 507);
  const db = await getDb();
  const [file] = await db.insert(files).values({ ownerId: user.id, name, mime: body.mime, size }).returning({ id: files.id });
  return Response.json({ id: file!.id });
});
