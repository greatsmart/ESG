import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { materials } from "@/db/schema";
import { findMaterial } from "@/lib/access";
import { fileContent, summarise } from "@/lib/ai";
import { fail, signedPost } from "@/lib/http";

export const maxDuration = 300;

/** The first student to ask pays one AI request. Everyone after reads the saved guide. */
export const POST = signedPost(async (user, body) => {
  const material = await findMaterial(user, body.materialId);
  if (!material?.fileId) return fail("This material has no file to read.", 404);
  const db = await getDb();
  return summarise(user, await fileContent(material.fileId), async (aiSummary) => {
    await db.update(materials).set({ aiSummary }).where(eq(materials.id, material.id));
  });
});
