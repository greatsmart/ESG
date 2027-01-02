import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { chatMessages, chats, files } from "@/db/schema";
import { isMinor } from "@/lib/age";
import { aiReady, fileContent, tutorReply, type Turn } from "@/lib/ai";
import { today } from "@/lib/dates";
import { hasRoomFor, redraw, saveFile, sniff } from "@/lib/files";
import { fail, signedPost, text } from "@/lib/http";
import { isId } from "@/lib/ids";
import { allow } from "@/lib/limits";
import { saveExchange } from "@/lib/navon-training";

export const maxDuration = 300;
const HISTORY = 30;

export const POST = signedPost(async (user, body) => {
  if (!aiReady()) return fail("Navon is not switched on for this site yet.", 503);
  const message = text(body.message, 6000);
  const db = await getDb();

  let photo: { mime: string; bytes: Uint8Array } | null = null;
  if (typeof body.photo === "string" && body.photo) {
    if (body.photo.length > 4_000_000) return fail("This photo is too large. Try a smaller one.", 413);
    const bytes = new Uint8Array(Buffer.from(body.photo, "base64"));
    const mime = sniff(bytes);
    if (!mime?.startsWith("image/")) return fail("Attach a JPG, PNG or WebP photo.");
    if (!(await allow(`photo:${user.id}`, 30, 86_400))) return fail("You have sent 30 photos today. Type the question instead.", 429);
    if (!(await hasRoomFor(bytes.length))) return fail("There is no space left for photos. Type the question instead.", 507);
    const drawn = await redraw(bytes, mime).catch(() => null);
    if (!drawn) return fail("This photo could not be opened. Try another one.");
    photo = { mime, bytes: drawn };
  }
  if (!message && !photo) return fail("Write a question first.");

  let chatId = body.chatId;
  if (chatId) {
    const [mine] = isId(chatId)
      ? await db.select({ id: chats.id }).from(chats).where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
      : [];
    if (!mine) return fail("This chat is not available.", 404);
  } else {
    const title = message.replace(/\s+/g, " ").slice(0, 70) || "Photo question";
    const [chat] = await db.insert(chats).values({ userId: user.id, title }).returning({ id: chats.id });
    chatId = chat!.id;
  }
  const id = chatId as string;
  const imageId = photo ? await saveFile(user.id, "question", photo.mime, photo.bytes) : null;
  const [asked] = await db.insert(chatMessages)
    .values({ chatId: id, role: "user", body: message || "Please help me with the question in this photo.", imageId })
    .returning({ id: chatMessages.id });

  const history = (await db.select().from(chatMessages).where(eq(chatMessages.chatId, id))
    .orderBy(asc(chatMessages.createdAt))).slice(-HISTORY);
  while (history[0]?.role === "assistant") history.shift();
  const messages: Turn[] = [];
  for (const item of history) {
    const content = [{ type: "text" as const, text: item.body }];
    messages.push({
      role: item.role,
      content: item.imageId ? [...(await fileContent(item.imageId)), ...content] : content,
    });
  }
  try {
    const response = await tutorReply(user, messages, async (full, model) => {
      await db.insert(chatMessages).values({ chatId: id, role: "assistant", body: full });
      // Only the words, never the photo, and only when an adult switched it on for this chat.
      if (body.keep === true && message && !isMinor(user, today())) await saveExchange(user.id, message, full, model);
    });
    response.headers.set("X-Chat-Id", id);
    return response;
  } catch (error) {
    // Nothing was answered, so leave no trace of a chat that never started.
    if (body.chatId) await db.delete(chatMessages).where(eq(chatMessages.id, asked!.id));
    else await db.delete(chats).where(eq(chats.id, id));
    if (imageId) await db.delete(files).where(eq(files.id, imageId));
    throw error;
  }
});
